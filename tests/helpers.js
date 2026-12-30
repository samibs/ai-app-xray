// Builds small made-up apps in a temporary folder.
import {mkdtempSync,mkdirSync,rmSync,writeFileSync} from 'node:fs';
import {randomBytes} from 'node:crypto';
import os from 'node:os';
import path from 'node:path';
import {check} from '../src/check.js';
import {rules} from '../src/rules.js';

export const temp=()=>mkdtempSync(path.join(os.tmpdir(),'xray-test-'));
export function app(files,name='demo'){const d=path.join(temp(),name);for(const[k,v]of Object.entries({'package.json':'{"name":"demo","version":"1.0.0"}',...files})){const f=path.join(d,k);mkdirSync(path.dirname(f),{recursive:true});writeFileSync(f,v)}return d}
export async function look(files,name){const d=app(files,name);try{return await check(d,{traces:false})}finally{rmSync(path.dirname(d),{recursive:true,force:true})}}
export const bad=r=>rules(r).filter(x=>x.st==='bad').map(x=>x.name);
export const random=n=>randomBytes(n);
// same outline as the real Umber Finch file: length, then an encrypted block, several times
export const sealed=()=>Buffer.concat([53730,62293,63179].flatMap(n=>{const h=Buffer.alloc(4);h.writeUInt32LE(n);return[h,randomBytes(n)]}));
export const hash=s=>{let h=0;for(const c of s)h=(h*31+c.charCodeAt(0))>>>0;return String(h)};
// an Electron archive holding the given files
export function asar(files){let at=0;const node={files:{}},body=[];for(const[k,v]of Object.entries(files)){const b=Buffer.from(v);node.files[k]={size:b.length,offset:String(at)};at+=b.length;body.push(b)}
 const j=Buffer.from(JSON.stringify(node)),pad=(4-j.length%4)%4,h=Buffer.alloc(16);h.writeUInt32LE(4,0);h.writeUInt32LE(8+j.length+pad,4);h.writeUInt32LE(4+j.length+pad,8);h.writeUInt32LE(j.length,12);return Buffer.concat([h,j,Buffer.alloc(pad),...body])}
