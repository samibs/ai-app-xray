// Reads what an app's built-in browser has kept, to see which outside companies it contacted on this computer.
// It counts requests and notes dates. Titles, account numbers and other values are looked at and never kept.
import {readdir,readFile,stat} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {withTable} from './sqlite.js';
import {byHost,KNOWN,OWNERS,service} from './knowledge/outside.js';

const PLACE={claude:['Claude'],chatgpt:['ChatGPT','Codex','com.openai.chat','OpenAI/ChatGPT']};
export const folders=app=>{const h=os.homedir(),base=process.platform==='darwin'?[path.join(h,'Library/Application Support')]:process.platform==='win32'?[process.env.APPDATA||path.join(h,'AppData/Roaming'),process.env.LOCALAPPDATA||path.join(h,'AppData/Local')]:[process.env.XDG_CONFIG_HOME||path.join(h,'.config'),process.env.XDG_CACHE_HOME||path.join(h,'.cache')];return base.flatMap(b=>(PLACE[app]||[]).flatMap(n=>[path.join(b,n),path.join(b,n,'Default')]))};
export async function caches(dir){const out=[];const add=async d=>{try{if((await stat(d)).isDirectory())out.push(d)}catch{}};
 for(const s of['Cache/Cache_Data','Cache','Network/Cache'])await add(path.join(dir,s));
 try{for(const p of await readdir(path.join(dir,'Partitions')))await add(path.join(dir,'Partitions',p,'Cache/Cache_Data'))}catch{}return out}
// the plain name of the app is not a title of a conversation
const PLAIN=/^(?:claude|chatgpt|codex|new chat|new conversation|settings|login|sign in|home|projects|recents|chats)?$/i,CHAT=/\/(?:chat|cowork|code|c|task|session|local_sessions|epitaxy)\/[\w-]{8,}/;
export function read(url){let u;try{u=new URL(url)}catch{return null}
 const q=u.searchParams,title=(q.get('t')||q.get('title')||'').replace(/\s*[-|\u2013]\s*(?:Claude|ChatGPT)\s*$/i,'').trim(),page=q.get('u')||q.get('url')||q.get('dl')||'';
 return{host:u.hostname.toLowerCase(),path:u.pathname,fields:[...q.keys()].length,names:[...new Set(q.keys())].filter(k=>/^[a-z][\w.\-[\]]{0,39}$/i.test(k)&&!/\d{5}/.test(k)),title:!PLAIN.test(title),chat:CHAT.test(page)||CHAT.test(q.get('p')||''),account:!!(q.get('ui')||q.get('user_id')||q.get('uid'))}}
const DATED=/\0date:([^\0]{10,40})\0/i,ENTRY=/\d\/\d\/(?:_dk_[^\s\0]+ [^\s\0]+ )?(https?:\/\/[^\s\0"<>\\]+)/g;
// newer versions of the browser keep the cache in a small database; it is opened for reading only
const table=async f=>{try{return await withTable(f,db=>{const out=[];for(const r of db.prepare("SELECT cache_key AS k, last_used/1000-11644473600000 AS at, head AS h FROM resources WHERE instr(cache_key,'http')>0").iterate()){const m=/https?:\/\/[^\s\0]+$/.exec(r.k.trim());if(m)out.push([m[0],Date.parse(DATED.exec(Buffer.from(r.h||[]).toString('latin1'))?.[1]||'')||Number(r.at)])}return out})}catch{return null}};
export async function study(app,dirs=folders(app)){
 const found=[];for(const d of dirs)found.push(...await caches(d));
 if(!found.length)return{looked:false,files:0,services:[],others:[]};
 const mine=OWNERS[app],rows=new Map,others=new Map;let files=0;const done=new Set,once=new Set;
 for(const dir of found){let names;try{names=await readdir(dir)}catch{continue}
  for(const n of names){const f=path.join(dir,n);if(done.has(f)||/_s$|^index|the-real-index|-journal$|-shm$|-wal$/.test(n))continue;done.add(f);let s,b;try{s=await stat(f);if(!s.isFile()||s.size>6e7)continue;b=await readFile(f)}catch{continue}files++;
   const text=b.toString('latin1'),simple=b.length>24&&b.readUInt32LE(0)===0xa7725c30&&b.readUInt32LE(4)===0xfcfb6d1b,urls=[];
   if(simple){const m=/https?:\/\/[^\s\0]+$/.exec(b.toString('latin1',20,Math.min(b.length,24+b.readUInt32LE(12))).trim());if(m)urls.push([m[0],Date.parse(DATED.exec(text.slice(24,3e5))?.[1]||'')||s.mtimeMs])}
   else if(text.startsWith('SQLite format 3')){const rows=await table(f);if(rows)for(const x of rows)urls.push(x);else for(const m of text.matchAll(ENTRY))urls.push([m[1],s.mtimeMs])}
   // other formats: only the names of entries count, not addresses that a page happens to mention
   else for(const m of text.matchAll(ENTRY)){urls.push([m[1],s.mtimeMs]);if(urls.length>2e4)break}
   for(const[x,at]of urls){if(once.has(x))continue;once.add(x);const r=read(x);if(!r)continue;const who=KNOWN[r.host]?service(KNOWN[r.host].service):byHost(r.host);
    if(who){const k=who[0]+' '+r.host,o=rows.get(k)||{service:who[0],address:r.host,requests:0,scripts:0,first:at,last:at,titles:0,chats:0,accounts:0,fields:0,names:[],when:[]};
     if(/\.js$/.test(r.path)&&!r.fields)o.scripts++;else{o.requests++;o.when.push([at,r.title]);if(r.title)o.titles++;if(r.chat)o.chats++;if(r.account)o.accounts++;o.fields=Math.max(o.fields,r.fields);for(const k of r.names)if(o.names.length<200&&!o.names.includes(k))o.names.push(k)}
     o.first=Math.min(o.first,at);o.last=Math.max(o.last,at);rows.set(k,o)}
    else if(!mine?.test(r.host))others.set(r.host,(others.get(r.host)||0)+1)}}}
 // on which days titles were sent, and how many requests came after the last one
 for(const o of rows.values()){const t=o.when.filter(x=>x[1]).map(x=>x[0]);if(t.length){const last=Math.max(...t);o.titled={first:Math.min(...t),last,after:o.when.filter(x=>x[0]>last).length}}delete o.when}
 return{looked:true,files,services:[...rows.values()].sort((a,b)=>b.requests-a.requests),others:[...others].sort((a,b)=>b[1]-a[1]).slice(0,60)}}
const many=(n,a,b)=>`${n.toLocaleString('en-GB')} ${n===1?a:b}`,day=t=>new Date(t).toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'});
export function verdict(c){if(!c?.looked)return'The app’s cache was not found on this computer, so this could not be checked.';
 const one=new Map;for(const s of c.services){const k=s.address in KNOWN?s.address:s.service,o=one.get(k);if(!o){one.set(k,{...s});continue}for(const f of['requests','scripts','titles','chats','accounts'])o[f]+=s[f];o.fields=Math.max(o.fields,s.fields);o.first=Math.min(o.first,s.first);o.last=Math.max(o.last,s.last);o.titled||=s.titled}
 const a=[...one.values()].filter(s=>s.address in KNOWN||s.requests);if(!a.length)return'No request to a known outside tracking or fraud company was found in the app’s cache. That does not rule one out, because the cache is emptied over time.';
 return a.map(s=>s.requests?`${many(s.requests,'request','requests')} to ${s.service}${s.address in KNOWN?' through '+s.address:''}, ${s.first===s.last||day(s.first)===day(s.last)?'on '+day(s.last):`from ${day(s.first)} to ${day(s.last)}`}. ${s.titles?`${s.titles} carried a page title that is more than the name of the app${s.chats?`, and ${s.chats} named a chat page`:''}.${s.titled?` ${s.titles===1?'It was sent':'They were sent'} ${day(s.titled.first)===day(s.titled.last)?'on '+day(s.titled.last):`from ${day(s.titled.first)} to ${day(s.titled.last)}`}. ${s.titled.after?`${many(s.titled.after,'request','requests')} after that carried none.`:'No later request was found.'}`:''}`:'None carried a page title beyond the name of the app.'}${s.accounts?` ${s.accounts} carried an account number.`:''}${s.fields>20?` The longest one had ${s.fields} fields.`:''}`:`The script of ${s.service} was loaded through ${s.address}, last on ${day(s.last)}. No request that sends data was found.`).join(' ')}
