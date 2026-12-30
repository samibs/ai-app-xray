// Reads the network log that Chrome-based apps can write about themselves. Only addresses are kept:
// the part after “?” can hold private codes, so it is dropped. Contents of messages are never in this log.
import {createReadStream} from 'node:fs';
import {createInterface} from 'node:readline';
export async function netlog(file){const urls=new Map,ips=new Set;let start=null,seen=0;
 try{for await(let l of createInterface({input:createReadStream(file),crlfDelay:Infinity})){
  if(start==null){const m=/"URL_REQUEST_START_JOB":\s*(\d+)/.exec(l);if(m)start=+m[1];continue}
  for(const m of l.matchAll(/"(?:address|remote_address|peer_address)":"\[?([\da-f.:]+?)\]?:\d+"/gi))ips.add(m[1]);
  if(!l.includes('"url"')||!l.includes(`"type":${start}`))continue;
  let e;try{e=JSON.parse(l.replace(/\]?\}?\s*,?\s*$/,x=>x.includes(']')?'}':x.replace(/,\s*$/,'')))}catch{continue}
  if(e.type!==start||!e.params?.url)continue;seen++;let u;try{u=new URL(e.params.url)}catch{continue}if(!/^(https?|wss?):$/.test(u.protocol))continue;
  const k=(e.params.method||'GET')+' '+u.host+u.pathname,v=urls.get(k);if(v)v.times++;else if(urls.size<5000)urls.set(k,{method:e.params.method||'GET',host:u.hostname,port:u.port,path:u.pathname.slice(0,300),times:1})}}catch(e){if(e.code!=='ENOENT')throw e}
 return{worked:start!=null&&seen>0,urls:[...urls.values()],ips}}
