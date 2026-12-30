// Runs one check from start to finish and returns the result as plain data.
import {APPS} from './knowledge/apps.js';
import {collect} from './files.js';
import {appOf,known} from './rules.js';
import {makeEngine} from './scan/engine.js';
import {umberTraces} from './traces.js';

export const VERSION='5.0.0';
export async function check(target,{app,progress=()=>{},traces=true}={}){
 const {root,name,inputs,unread}=await collect(target);
 if(!inputs.length)throw Error(unread.length?`Nothing in “${root}” could be read. ${unread[0].why}`:`“${root}” is empty.`);
 const scan=makeEngine(APPS.flatMap(a=>a.checks.map(c=>[a.id+':'+c[0],c[1],c[2]])));
 const started=Date.now(),r=await scan(inputs,progress);
 r.closed.push(...unread);
 const seen=known({...r,source:name});
 Object.assign(r,{id:started,took:Date.now()-started,by:VERSION,source:name,folder:root,computer:process.platform,app:seen||app||'other',sure:!!seen});
 if(traces&&appOf(r).trace)r.traces=await umberTraces();
 return r}
