// Reads the small database in which a built-in browser keeps what a page has stored: LevelDB in most
// versions, SQLite in the newest ones. It is opened for reading only. The caller names the entries it wants, and nothing else is returned.
import {readdir,readFile,stat} from 'node:fs/promises';
import path from 'node:path';
import {withTable} from './sqlite.js';

function snappy(b){let p=0,n=0,s=0,c;do{c=b[p++];n+=(c&127)*2**s;s+=7}while(c&128);if(n>5e7)throw Error('too large');const o=Buffer.alloc(n);let w=0;
 while(p<b.length&&w<n){const t=b[p++],k=t&3;if(!k){let l=t>>2;if(l>59){const x=l-59;l=b.readUIntLE(p,x);p+=x}l++;b.copy(o,w,p,p+l);p+=l;w+=l;continue}
  let l,d;if(k===1){l=(t>>2&7)+4;d=(t>>5)<<8|b[p++]}else if(k===2){l=(t>>2)+1;d=b.readUInt16LE(p);p+=2}else{l=(t>>2)+1;d=b.readUInt32LE(p);p+=4}
  if(!d||d>w)throw Error('damaged');while(l--&&w<n){o[w]=o[w-d];w++}}return o}
const reader=(b,p=0)=>({get p(){return p},left:()=>b.length-p,num(){let r=0,s=0,c;do{if(p>=b.length)throw Error('damaged');c=b[p++];r+=(c&127)*2**s;s+=7}while(c&128);return r},take(n){if(p+n>b.length)throw Error('damaged');return b.subarray(p,p+=n)}});
function block(b,off,size){const raw=b.subarray(off,off+size),kind=b[off+size];if(kind>1)throw Error('unknown compression');return kind?snappy(raw):raw}
function*entries(b){const end=b.length-4-4*b.readUInt32LE(b.length-4),r=reader(b.subarray(0,end));let key=Buffer.alloc(0);while(r.left()>0){const same=r.num(),more=r.num(),v=r.num();key=Buffer.concat([key.subarray(0,same),r.take(more)]);yield[key,r.take(v)]}}
function*table(b){if(b.length<48||b.readUInt32LE(b.length-8)!==0x8b80fb57)throw Error('not a table');const f=reader(b,b.length-48);f.num();f.num();
 for(const[,h]of entries(block(b,f.num(),f.num()))){const r=reader(h);for(const[k,v]of entries(block(b,r.num(),r.num())))yield[k.subarray(0,-8),v,Number(k.readBigUInt64LE(k.length-8)>>8n)]}}
function*log(b){let part=[];for(let p=0;p+7<=b.length;){const room=32768-p%32768;if(room<7){p+=room;continue}const n=b.readUInt16LE(p+4),t=b[p+6];if(!t&&!n){p+=room;continue}
  part.push(b.subarray(p+7,p+7+n));p+=7+n;if(t!==1&&t!==4)continue;const w=Buffer.concat(part);part=[];if(w.length<12)continue;const at=Number(w.readBigUInt64LE(0)),r=reader(w,12);let i=0;
  try{while(r.left()>0){const kind=r.take(1)[0],k=r.take(r.num()),v=kind?r.take(r.num()):Buffer.alloc(0);yield[k,v,at+i++]}}catch{}}}
const words=v=>v[0]===0?v.subarray(1).toString('utf16le'):v.subarray(1).toString('latin1');
// looks up exact names; gives the newest value that is still in the files, also when it was removed later
export async function stored(dirs,wanted){const out={looked:false,unread:0,found:{}},best={};
 for(const d of dirs){const at=[d];try{for(const p of await readdir(path.join(d,'Partitions')))at.push(path.join(d,'Partitions',p))}catch{}
  for(const home of at){const f=path.join(home,'LocalStorage');let there=false;try{there=(await stat(f)).isFile()}catch{}
   if(there){out.looked=true;try{await withTable(f,db=>{const q=db.prepare('SELECT value AS v,value_compression_type AS c FROM map_entries WHERE key=?');for(const w of wanted)for(const r of q.all(Buffer.from('\x01'+w,'latin1'))){let v=Buffer.from(r.v);try{if(r.c)v=snappy(v)}catch{v=Buffer.alloc(1)}best[w]=Infinity;out.found[w]=words(v)||' '}})}catch(e){out.unread++}}
   const a=path.join(home,'Local Storage/leveldb');let names;try{names=await readdir(a)}catch{continue}out.looked=true;
   for(const n of names){const kind=/\.log$/.test(n)?log:/\.(ldb|sst)$/.test(n)?table:null;if(!kind)continue;
    try{for(const[k,v,seq]of kind(await readFile(path.join(a,n)))){const s=k.toString('latin1'),i=s.indexOf('\0',1),name=i>0&&s[0]==='_'?words(k.subarray(i+1)):'';if(wanted.includes(name)&&v.length&&!(best[name]>seq)){best[name]=seq;out.found[name]=words(v)}}}catch{out.unread++}}}}
 return out}
