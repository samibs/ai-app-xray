// What was learned from every version so far: each name, with the first and the last version that carried it.
// So a new version can be told apart in three ways: never seen before, back after it had been removed, and gone.
import {order} from './releases.js';
import {cards,covers,own,place,words} from './rules.js';

const GRADE={bad:3,did:2,ask:2,told:1,job:1,part:0};
// everything in one version that has a name, by kind
export function names(r){const o={
  signs:[...cards(r).map(f=>[f.id,words(r,f.id)[0]]),...own(r).filter(x=>x.hit).map(x=>[r.app+':'+x.c[0],x.c[4]])].map(([id,title])=>[id,{title,at:place(r,id).at}]),
  covers:covers(r).map(p=>[p.n,{at:p.at}]),parts:(r.parts?.all||[]).map(n=>[n,{}]),words:(r.parts?.words||[]).map(w=>[w[0],{}]),
  companies:(r.outside||[]).filter(x=>x.service||x.leads).map(x=>{const who=x.service||x.leads.split('.').slice(-2).join('.');return[x.address+' '+who,{title:`${who} behind ${x.address}`,sure:x.sure,known:!!x.service}]}),
  switches:r.sw.map(x=>[x[1]||x[0],{}])};
 return Object.fromEntries(Object.entries(o).map(([k,v])=>[k,new Map(v)]))}
export function learn(checks){const m={versions:0,kinds:{}};for(const r of[...checks].sort((a,b)=>order(a.pkg.version,b.pkg.version))){m.versions++;m.newest=r.pkg.version;m.oldest??=r.pkg.version;for(const[k,v]of Object.entries(names(r))){const t=m.kinds[k]??={};for(const n of v.keys()){const e=Object.hasOwn(t,n)?t[n]:(t[n]={first:r.pkg.version,times:0});e.last=r.pkg.version;e.times++}}}return m}

export function news(r,earlier){const before=earlier.filter(x=>order(x.pkg.version,r.pkg.version)<0).sort((a,b)=>order(b.pkg.version,a.pkg.version)),last=before[0],now=names(r),out={first:!last,since:last?.pkg.version||'',known:before.length,fresh:{},back:{},gone:{},worse:[],level:'quiet'};
 if(!last)return out;const mem=learn(before),old=names(last);
 for(const[k,v]of Object.entries(now)){const t=mem.kinds[k]||{};out.fresh[k]=[];out.back[k]=[];
  for(const[n,x]of v)if(!old[k].has(n)){if(Object.hasOwn(t,n))out.back[k].push({n,...x,last:t[n].last});else out.fresh[k].push({n,...x})}
  out.gone[k]=[...old[k]].filter(([n])=>!v.has(n)).map(([n,x])=>({n,...x}))}
 for(const[id,x]of now.signs){const was=old.signs.get(id);if((GRADE[x.at]||0)>(was?GRADE[was.at]||0:0))out.worse.push({id,...x,was:was?.at||''})}
 const add=k=>[...out.fresh[k],...out.back[k]];
 if(out.worse.some(x=>x.at==='bad')||add('covers').some(x=>x.at==='check')||add('companies').some(x=>x.sure>1))out.level='alarm';
 else if(out.worse.some(x=>GRADE[x.at]===2)||add('covers').length||add('companies').some(x=>x.known))out.level='look';
 return out}
