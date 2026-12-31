// What is new and what is gone between two checks of the same app.
import {T} from './knowledge/texts.js';
import {cards,covers,label,own,rules,ST} from './rules.js';

// build tools put a changing code in file names; without it the same file can be recognised in both versions
const plain=p=>p.replace(/[-.][A-Za-z0-9_-]{8,}(?=\.\w+$)/,'');
const minus=(a,b,key)=>{const k=new Set(b.map(key));return a.filter(x=>!k.has(key(x)))};
const signs=r=>[...own(r).filter(x=>x.hit).map(x=>x.c[4]),...cards(r).map(f=>T[f.id][0])];

export function compare(now,before){
 const ra=rules(before),both=(a,b,k)=>({added:minus(a,b,k),gone:minus(b,a,k)});
 const files=both(now.inv,before.inv,x=>plain(x[0]));
 return{from:{label:label(before),id:before.id},to:{label:label(now),id:now.id},
  sameVersion:before.pkg?.version===now.pkg?.version,sameScanner:before.by===now.by,cut:[now,before].some(r=>r.inv.length>=1200||r.hosts.length>=300),
  parts:now.parts&&before.parts?both(now.parts.all,before.parts.all,x=>x):null,covers:now.parts&&before.parts?both(covers(now).map(p=>p.n),covers(before).map(p=>p.n),x=>x):null,
  signs:both(signs(now),signs(before),x=>x),files,hosts:both(now.hosts,before.hosts,x=>x),switches:both(now.sw,before.sw,x=>x[0]),
  rules:rules(now).map((x,i)=>({name:x.name,before:ST[ra[i].st][0],now:ST[x.st][0]})).filter(x=>x.before!==x.now)}}
