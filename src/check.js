// Runs one check from start to finish and returns the result as plain data.
import {APPS} from './knowledge/apps.js';
import {collect} from './files.js';
import {appOf,known} from './rules.js';
import {makeEngine} from './scan/engine.js';
import {umberTraces} from './traces.js';
import {VERSION} from './version.js';
import {study} from './cache.js';
import {later} from './later.js';
import {footprints} from './footprints.js';
import {follow,outside} from './outside.js';
import {decode} from './knowledge/fields.js';
import {starters} from './knowledge/starter.js';
import {byHost,KNOWN,OWNERS} from './knowledge/outside.js';
export {VERSION};

// Programs for the command line come as one compiled file. Its texts can be read and its code cannot, so a word such as
// “password” does not show what the program does. These signs need code; a recording can still show the real thing.
const NEEDS_CODE=['secrets','programs','network','persist','reach','staff','activity','screen','door','odd'];
// what is looked for in code that was downloaded later; the other signs need the app’s own screens to judge
const LATER=['known','pageprint','warning'];
// the script of an outside company says itself what its short field names stand for
async function meanings(inputs){for(const i of inputs){const h=i.path.split('/')[1]||'';if(!KNOWN[h]?.leads&&!byHost(h))continue;const m=decode(await i.blob.text());if(Object.keys(m).length)return m}return{}}
export async function check(target,{app,progress=()=>{},traces=true,online=false,ask,dirs}={}){
 const {root,name,inputs,unread}=await collect(target);
 if(!inputs.length)throw Error(unread.length?`Nothing in “${root}” could be read. ${unread[0].why}`:`“${root}” is empty.`);
 const engine=()=>makeEngine(APPS.flatMap(a=>a.checks.map(c=>[a.id+':'+c[0],c[1],c[2]])));
 const started=Date.now(),r=await engine()(inputs,progress),scripts=r.scripts;delete r.scripts;
 r.closed.push(...unread);
 let means={},starts=[];
 const seen=known({...r,source:name});
 Object.assign(r,{id:started,took:Date.now()-started,by:VERSION,source:name,folder:root,computer:process.platform,app:seen||app||'other',sure:!!seen});
 if(appOf(r).cli){const words=r.found.filter(f=>NEEDS_CODE.includes(f.id));r.found=r.found.filter(f=>!words.includes(f));r.textOnly=words.map(f=>f.id);r.closed.push({path:r.sha?.[0]?.[0]||name,why:'It is a compiled program. Its texts were read, but its code is not readable, so what the program does with them was not judged.'});
  r.pkg={...r.pkg,name:appOf(r).name,version:/^\d+(?:\.\d+)+/.exec(r.pkg?.version||name)?.[0]||''}}
 // code the app fetched after installation, as far as its cache still holds it
 if(traces&&OWNERS[r.app]){const found=[],note=(id,o,f)=>{const old=found.find(x=>x.id===id),ev=f.ev.slice(0,Math.max(0,400-(old?.ev.length||0)));if(old)old.ev.push(...ev);else found.push({id,only:!o,ev:[...ev]});if(o){o.n+=f.n;o.files+=f.files;o.ev.push(...ev)}return o};
  const l=await later(r.app,scripts,dirs,async inputs=>{if(!Object.keys(means).length)means=await meanings(inputs);starts=await starters(inputs,starts);const x=await engine()(inputs,progress);
   for(const f of x.found.filter(f=>LATER.includes(f.id)))if(!note(f.id,r.found.find(y=>y.id===f.id),f))r.found.push(f);
   for(const[k,c]of Object.entries(x.checks))if(k.startsWith(r.app+':')&&!note(k,r.checks[k],c))r.checks[k]=c;
   for(const s of x.settings)if(!r.settings.some(y=>y.address===s.address))r.settings.push(s)});
  r.later={looked:l.looked,scripts:l.scripts,same:l.same,read:l.read,unread:l.unread,why:l.why,found}}
 // who answers at the addresses that carry the supplier’s name
 const own=(r.named||[]).filter(h=>OWNERS[r.app]?.test(h)).sort(),to=[...new Set([...own,...r.settings.filter(s=>s.under).map(s=>s.address)])].filter(h=>!/staging|example|localhost/.test(h)).slice(0,160);delete r.named;
 r.dns=online||ask?await follow(to,ask):null;r.outside=outside(r.settings,own,r.dns);
 for(const[id,level,test]of[['cloaked',3,x=>x.sure>1],['cloak',2,x=>x.sure===1]]){const a=r.outside.filter(test);if(a.length)r.found.push({id,level,n:a.length,files:a.length,ev:a.map(x=>({path:x.path||'Internet addresses named in the app',text:x.address+(x.leads?' leads to '+x.leads:'')+' ('+x.service+')'+(x.setting?', set as '+x.setting:''),eng:false}))})}
 r.found.sort((a,b)=>b.level-a.level||b.files-a.files);
 if(traces&&OWNERS[r.app]){r.cache=await study(r.app,dirs);for(const s of r.cache.services)if(s.service==='Sift'){s.means=means;s.starts=starts}r.prints=await footprints(r.app,{dirs})}
 if(traces&&appOf(r).trace)r.traces=await umberTraces();
 return r}
