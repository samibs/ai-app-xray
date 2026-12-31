// A stand-in for the suppliers' download servers: a signed package list, a Mac feed and the files behind them.
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {cpSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import {crc32} from 'node:zlib';

const sha=b=>createHash('sha256').update(b).digest('hex'),has=p=>{try{execFileSync(p,['--version'],{stdio:'ignore'});return true}catch{return false}};
export const tools=has('gpg')&&has('dpkg-deb')&&typeof crc32==='function';
export function deb(dir,version,files,pack='claude-desktop'){const d=path.join(dir,'deb-'+version);mkdirSync(path.join(d,'DEBIAN'),{recursive:true});writeFileSync(path.join(d,'DEBIAN/control'),`Package: ${pack}\nVersion: ${version}\nArchitecture: amd64\nMaintainer: x <x@example.com>\nDescription: x\n`);const to=path.join(d,'usr/lib',pack);
 if(typeof files==='string')cpSync(files,to,{recursive:true});else for(const[k,v]of Object.entries(files)){mkdirSync(path.dirname(path.join(to,k)),{recursive:true});writeFileSync(path.join(to,k),v,{mode:k===pack?0o755:0o644})}
 const out=path.join(dir,version+'.deb');execFileSync('dpkg-deb',['-Zgzip','--root-owner-group','-b',d,out],{stdio:'ignore'});return readFileSync(out)}
export function zip(files){const parts=[],dir=[];let at=0;for(const[k,v]of Object.entries(files)){const n=Buffer.from(k),b=Buffer.from(v),h=Buffer.alloc(30),c=Buffer.alloc(46);h.writeUInt32LE(0x04034b50,0);h.writeUInt32LE(crc32(b),14);h.writeUInt32LE(b.length,18);h.writeUInt32LE(b.length,22);h.writeUInt16LE(n.length,26);c.writeUInt32LE(0x02014b50,0);c.writeUInt32LE(crc32(b),16);c.writeUInt32LE(b.length,20);c.writeUInt32LE(b.length,24);c.writeUInt16LE(n.length,28);c.writeUInt32LE(at,42);parts.push(h,n,b);dir.push(c,n);at+=30+n.length+b.length}
 const d=Buffer.concat(dir),e=Buffer.alloc(22);e.writeUInt32LE(0x06054b50,0);e.writeUInt16LE(dir.length/2,8);e.writeUInt16LE(dir.length/2,10);e.writeUInt32LE(d.length,12);e.writeUInt32LE(at,16);return Buffer.concat([...parts,d,e])}
export async function shop(dir){const home=path.join(dir,'gpg');mkdirSync(home,{mode:0o700});const gpg=(...a)=>execFileSync('gpg',['--homedir',home,'--batch','--no-tty','--pinentry-mode','loopback','--passphrase','',...a],{stdio:['ignore','pipe','ignore']});
 const make=n=>{gpg('--quick-gen-key',n,'ed25519','sign','never');return/fpr:+([0-9A-F]{40})/.exec(gpg('--list-keys','--with-colons',n))[1]},key=make('shop@example.com'),other=make('thief@example.com');
 const files=new Map([['/key.asc',gpg('--armor','--export')]]),server=http.createServer((q,r)=>{const b=files.get(q.url);r.statusCode=b?200:404;r.end(b||'')});await new Promise(d=>server.listen(0,'127.0.0.1',d));const base=`http://127.0.0.1:${server.address().port}`;
 const offer=(debs,by=key)=>{let list='';for(const[v,b]of Object.entries(debs)){files.set(`/pool/${v}.deb`,b);list+=`Package: claude-desktop\nVersion: ${v}\nFilename: pool/${v}.deb\nSize: ${b.length}\nSHA256: ${sha(b)}\n\n`}files.set('/dists/stable/main/binary-amd64/Packages',Buffer.from(list));const body=path.join(dir,'Release');writeFileSync(body,`Suite: stable\nSHA256:\n ${sha(list)} ${list.length} main/binary-amd64/Packages\n`);files.set('/dists/stable/InRelease',gpg('--default-key',by,'--clearsign','--output','-',body))};
 const split=()=>{const body=path.join(dir,'Release');files.set('/dists/stable/Release',readFileSync(body));files.set('/dists/stable/Release.gpg',gpg('--default-key',key,'--armor','--detach-sign','--output','-',body))};
 const mac=zips=>{for(const[v,b]of Object.entries(zips))files.set(`/mac/${v}/Claude-ab12.zip`,b);files.set('/mac.json',Buffer.from(JSON.stringify({releases:Object.keys(zips).map(v=>({version:v,updateTo:{version:v,url:`${base}/mac/${v}/Claude-ab12.zip`}}))})))};
 return{files,offer,split,mac,other,sha,close:()=>server.close(),linux:{id:'claude-linux',app:'claude',name:'Claude for Linux',kind:'apt',base,pack:'claude-desktop',keyUrl:base+'/key.asc',key},macs:{id:'claude-mac',app:'claude',name:'Claude for Mac',kind:'squirrel',feed:base+'/mac.json',from:new RegExp('^'+base.replaceAll('.','\\.')+'/mac/(\\d+(?:\\.\\d+)+)/Claude-[0-9a-f]+\\.zip$'),second:base+'/cask'}}}
