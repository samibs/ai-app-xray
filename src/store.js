// Keeps every check in checks/, one file each, so that versions can be compared later.
import {mkdir,readFile,readdir,writeFile} from 'node:fs/promises';
import path from 'node:path';

export const safe=s=>String(s).normalize('NFKD').replace(/[^\w.-]+/g,'-').replace(/^[-.]+|[-.]+$/g,'').slice(0,60)||'app';
export const stamp=t=>{const d=new Date(t),p=n=>String(n).padStart(2,'0');return`${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`};

export async function save(dir,r){await mkdir(dir,{recursive:true});const f=path.join(dir,`${stamp(r.id)}_${r.app}_${safe(r.pkg?.version||'unknown')}.json`);await writeFile(f,JSON.stringify(r));return f}
export async function load(file){let r;try{r=JSON.parse(await readFile(file,'utf8'))}catch(e){throw Error(`“${file}” is not a saved check: ${e.message}`)}if(!r?.found||!r.id||!r.sw)throw Error(`“${file}” is not a saved check.`);return{...r,file}}
export async function list(dir){let n;try{n=await readdir(dir)}catch{return[]}const out=[];for(const f of n.filter(f=>f.endsWith('.json')).sort())try{out.push(await load(path.join(dir,f)))}catch(e){console.error('Skipped: '+e.message)}return out.sort((a,b)=>b.id-a.id)}
// the one to compare with: the newest earlier check of the same app and scope, a different version if there is one
export const previous=(all,r)=>{const same=all.filter(x=>x.app===r.app&&x.source===r.source&&x.pkg?.name===r.pkg?.name&&x.id<r.id);return same.find(x=>x.pkg?.version!==r.pkg?.version)||same[0]||null};
