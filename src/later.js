// Code that an app downloads after installation is not in its installed files. The built-in browser keeps
// a copy of it for a while. This reads those copies, so that they can be examined like the installed code.
import {readdir,readFile,stat} from 'node:fs/promises';
import path from 'node:path';
import zlib from 'node:zlib';
import {caches,folders} from './cache.js';
import {withTable} from './sqlite.js';

const EOF=Buffer.from('d8410d97456ffaf4','hex'),MAX=6e7,CODE=/\.m?js$/i;
const unpack=(b,how)=>{const o={maxOutputLength:2e8};if(/zstd/i.test(how)||b.length>4&&b.readUInt32LE(0)===0xfd2fb528){if(!zlib.zstdDecompressSync)throw Error('needs a newer version of Node.js');return zlib.zstdDecompressSync(b,o)}if(/\bbr\b/i.test(how))return zlib.brotliDecompressSync(b,o);if(b[0]===31&&b[1]===139)return zlib.gunzipSync(b,o);if(/deflate/i.test(how))return zlib.inflateSync(b,o);return b};
const says=(head,name)=>new RegExp('\\0'+name+':\\s*([^\\0]*)','i').exec(head.toString('latin1'))?.[1]||'';
// one file per answer: start, name, body, end mark, headers, end mark
function single(b){if(b.length<72||b.readUInt32LE(0)!==0xa7725c30||b.readUInt32LE(4)!==0xfcfb6d1b)return null;const from=24+b.readUInt32LE(12),url=/https?:\/\/[^\s\0]+$/.exec(b.toString('latin1',24,from))?.[0],end=b.length-24;if(!url||!b.subarray(end,end+8).equals(EOF))return null;
 const n=b.readUInt32LE(end+16),h=end-(b.readUInt32LE(end+8)&2?32:0)-n,stop=h-24;return stop<from||!b.subarray(stop,stop+8).equals(EOF)?null:{url,head:b.subarray(h,h+n),body:b.subarray(from,stop)}}
const rows=(f,use)=>withTable(f,async db=>{const part=db.prepare('SELECT blob AS b FROM blobs WHERE res_id=? ORDER BY start');for(const r of db.prepare("SELECT res_id AS id,cache_key AS k,head AS h,body_end AS n FROM resources WHERE doomed=0 AND instr(cache_key,'http')>0").all()){const url=/https?:\/\/[^\s\0]+$/.exec(r.k.trim())?.[0];if(url&&r.n>0&&r.n<MAX)await use(url,Buffer.from(r.h||[]),()=>Buffer.concat(part.all(r.id).map(x=>Buffer.from(x.b))))}});

// A well-used app keeps tens of thousands of scripts, more than fits in memory at once. They are handed over in
// portions, so that every one of them is read.
const PORTION=2.5e8,LIMIT=6e9;
// installed: file names of the scripts that came with the app; a script with the same name was examined there
export async function later(app,installed=new Set,dirs=folders(app),use=null){const out={looked:false,scripts:0,same:0,read:0,unread:0,why:'',inputs:[]},seen=new Set;let room=LIMIT,held=0;
 const hand=async()=>{if(use&&out.inputs.length){const x=out.inputs;out.inputs=[];held=0;await use(x)}};
 const take=async(url,head,body)=>{let u;try{u=new URL(url)}catch{return}if(!CODE.test(u.pathname)&&!/javascript/i.test(says(head,'content-type')))return;const id=u.host+u.pathname;if(seen.has(id))return;seen.add(id);out.scripts++;const base=u.pathname.split('/').pop();if(installed.has(base)){out.same++;return}
  try{const b=unpack(typeof body==='function'?body():body,says(head,'content-encoding'));if(!b.length)return;if(b.length>room)throw Error('there was more than this program reads in one check');room-=b.length;held+=b.length;out.read++;out.inputs.push({at:Date.parse(says(head,'date'))||0,path:'Downloaded later/'+u.hostname+u.pathname+(CODE.test(u.pathname)?'':'.js'),blob:new Blob([b])})}catch(e){out.unread++;out.why||=e.message;return}
  if(held>PORTION)await hand()};
 for(const d of dirs)for(const c of await caches(d)){out.looked=true;let names;try{names=await readdir(c)}catch{continue}
  for(const n of names){if(/_1$|_s$|^index|-journal$|-shm$|-wal$/.test(n))continue;const f=path.join(c,n);try{const s=await stat(f);if(!s.isFile()||s.size>2e9)continue;
    if(/^sqldb/.test(n)){try{await rows(f,take)}catch(e){if(!/no such table/.test(e.message)){out.unread++;out.why||=e.message}}continue}
    if(s.size>MAX)continue;const x=single(await readFile(f));if(x)await take(x.url,x.head,x.body)}catch{}}}
 await hand();return out}
