// Reads what an app's built-in browser has kept, to see which outside companies it contacted on this computer.
// It counts requests and notes dates. Titles, account numbers and other values are looked at and never kept.
import {readdir,readFile,stat} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {byHost,KNOWN,service} from './knowledge/outside.js';
import {OWNERS} from './record/signs.js';

const PLACE={claude:['Claude'],chatgpt:['ChatGPT','Codex','com.openai.chat','OpenAI/ChatGPT']};
export const folders=app=>{const h=os.homedir(),base=process.platform==='darwin'?[path.join(h,'Library/Application Support')]:process.platform==='win32'?[process.env.APPDATA||path.join(h,'AppData/Roaming'),process.env.LOCALAPPDATA||path.join(h,'AppData/Local')]:[process.env.XDG_CONFIG_HOME||path.join(h,'.config'),process.env.XDG_CACHE_HOME||path.join(h,'.cache')];return base.flatMap(b=>(PLACE[app]||[]).map(n=>path.join(b,n)))};
async function caches(dir){const out=[];const add=async d=>{try{if((await stat(d)).isDirectory())out.push(d)}catch{}};
 for(const s of['Cache/Cache_Data','Cache','Network/Cache'])await add(path.join(dir,s));
 try{for(const p of await readdir(path.join(dir,'Partitions')))await add(path.join(dir,'Partitions',p,'Cache/Cache_Data'))}catch{}return out}
// the plain name of the app is not a title of a conversation
const PLAIN=/^(?:claude|chatgpt|codex|new chat|new conversation|settings|login|sign in|home|projects|recents|chats)?$/i,CHAT=/\/(?:chat|cowork|code|c|task|session|local_sessions|epitaxy)\/[\w-]{8,}/;
export function read(url){let u;try{u=new URL(url)}catch{return null}
 const q=u.searchParams,title=(q.get('t')||q.get('title')||'').replace(/\s*[-|\u2013]\s*(?:Claude|ChatGPT)\s*$/i,'').trim(),page=q.get('u')||q.get('url')||q.get('dl')||'';
 return{host:u.hostname.toLowerCase(),path:u.pathname,fields:[...q.keys()].length,title:!PLAIN.test(title),chat:CHAT.test(page)||CHAT.test(q.get('p')||''),account:!!(q.get('ui')||q.get('user_id')||q.get('uid'))}}
export async function study(app,dirs=folders(app)){
 const found=[];for(const d of dirs)found.push(...await caches(d));
 if(!found.length)return{looked:false,files:0,services:[],others:[]};
 const mine=OWNERS[app],rows=new Map,others=new Map;let files=0;const done=new Set;
 for(const dir of found){let names;try{names=await readdir(dir)}catch{continue}
  for(const n of names){const f=path.join(dir,n);if(done.has(f)||/_s$|^index|the-real-index/.test(n))continue;done.add(f);let s,b;try{s=await stat(f);if(!s.isFile()||s.size>6e7)continue;b=await readFile(f)}catch{continue}files++;
   const simple=b.length>24&&b.readUInt32LE(0)===0xa7725c30&&b.readUInt32LE(4)===0xfcfb6d1b,urls=[];
   if(simple){const key=b.toString('latin1',20,Math.min(b.length,24+b.readUInt32LE(12))),m=/https?:\/\/[^\s\0]+$/.exec(key.trim());if(m)urls.push(m[0])}
   else for(const m of b.toString('latin1').matchAll(/https?:\/\/[\w.-]+\/[^\s\0"'<>\\]{0,6000}/g)){urls.push(m[0]);if(urls.length>5000)break}
   const at=simple?(Date.parse(/\0date:([^\0]{10,40})\0/i.exec(b.toString('latin1',24,Math.min(b.length,3e5)))?.[1]||'')||s.mtimeMs):s.mtimeMs;
   for(const x of urls){const r=read(x);if(!r)continue;const who=KNOWN[r.host]?service(KNOWN[r.host].service):byHost(r.host);
    if(who){const k=who[0]+' '+r.host,o=rows.get(k)||{service:who[0],address:r.host,requests:0,scripts:0,first:at,last:at,titles:0,chats:0,accounts:0,fields:0};
     if(/\.js$/.test(r.path)&&!r.fields)o.scripts++;else{o.requests++;if(r.title)o.titles++;if(r.chat)o.chats++;if(r.account)o.accounts++;o.fields=Math.max(o.fields,r.fields)}
     o.first=Math.min(o.first,at);o.last=Math.max(o.last,at);rows.set(k,o)}
    else if(!mine?.test(r.host))others.set(r.host,(others.get(r.host)||0)+1)}}}
 return{looked:true,files,services:[...rows.values()].sort((a,b)=>b.requests-a.requests),others:[...others].sort((a,b)=>b[1]-a[1]).slice(0,60)}}
const many=(n,a,b)=>`${n.toLocaleString('en-GB')} ${n===1?a:b}`,day=t=>new Date(t).toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'});
export function verdict(c){if(!c?.looked)return'The app’s cache was not found on this computer, so this could not be checked.';
 const a=c.services.filter(s=>s.address in KNOWN||s.requests);if(!a.length)return'No request to a known outside tracking or fraud company was found in the app’s cache. That does not rule one out, because the cache is emptied over time.';
 return a.map(s=>s.requests?`${many(s.requests,'request','requests')} to ${s.service}${s.address in KNOWN?' through '+s.address:''}, ${s.first===s.last||day(s.first)===day(s.last)?'on '+day(s.last):`from ${day(s.first)} to ${day(s.last)}`}. ${s.titles?`${s.titles} carried a page title that is more than the name of the app${s.chats?`, and ${s.chats} named a chat page`:''}.`:'None carried a page title beyond the name of the app.'}${s.accounts?` ${s.accounts} carried an account number.`:''}`:`The script of ${s.service} was loaded through ${s.address}, last on ${day(s.last)}. No request that sends data was found.`).join(' ')}
