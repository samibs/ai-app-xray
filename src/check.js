// Runs one check from start to finish and returns the result as plain data.
import {APPS} from './knowledge/apps.js';
import {collect} from './files.js';
import {appOf,known} from './rules.js';
import {makeEngine} from './scan/engine.js';
import {umberTraces} from './traces.js';
import {study} from './cache.js';
import {follow,outside} from './outside.js';
import {OWNERS} from './record/signs.js';

export const VERSION='8.0.0';
export async function check(target,{app,progress=()=>{},traces=true,online=false,ask}={}){
 const {root,name,inputs,unread}=await collect(target);
 if(!inputs.length)throw Error(unread.length?`Nothing in “${root}” could be read. ${unread[0].why}`:`“${root}” is empty.`);
 const scan=makeEngine(APPS.flatMap(a=>a.checks.map(c=>[a.id+':'+c[0],c[1],c[2]])));
 const started=Date.now(),r=await scan(inputs,progress);
 r.closed.push(...unread);
 const seen=known({...r,source:name});
 Object.assign(r,{id:started,took:Date.now()-started,by:VERSION,source:name,folder:root,computer:process.platform,app:seen||app||'other',sure:!!seen});
 // who answers at the addresses that carry the supplier’s name
 const own=(r.named||[]).filter(h=>OWNERS[r.app]?.test(h)).sort(),to=[...new Set([...own,...r.settings.filter(s=>s.under).map(s=>s.address)])].filter(h=>!/staging|example|localhost/.test(h)).slice(0,160);delete r.named;
 r.dns=online||ask?await follow(to,ask):null;r.outside=outside(r.settings,own,r.dns);
 for(const[id,level,test]of[['cloaked',3,x=>x.sure>1],['cloak',2,x=>x.sure===1]]){const a=r.outside.filter(test);if(a.length)r.found.push({id,level,n:a.length,files:a.length,ev:a.map(x=>({path:x.path||'Internet addresses named in the app',text:x.address+(x.leads?' leads to '+x.leads:'')+' ('+x.service+')'+(x.setting?', set as '+x.setting:''),eng:false}))})}
 r.found.sort((a,b)=>b.level-a.level||b.files-a.files);
 if(traces&&OWNERS[r.app])r.cache=await study(r.app);
 if(traces&&appOf(r).trace)r.traces=await umberTraces();
 return r}
