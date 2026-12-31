// Results that are published name the file and the finding. The code of the app itself is left out.
// Everything that was judged from that code is decided first and kept, so the result does not change.
import {isQuiet,place,swGroups} from './rules.js';

const files=ev=>{const seen=new Set;return ev.filter(e=>!seen.has(e.path)&&seen.add(e.path)).map(e=>({path:e.path,text:'',eng:!!e.eng}))};
export function slim(r){if(r.slim)return r;const ids=[...r.found.map(f=>f.id),...Object.keys(r.checks)],placed=Object.fromEntries(ids.map(id=>[id,{...place(r,id),said:''}]));
 return{...r,slim:true,placed,quiet:isQuiet(r),says:{},flags:[],found:r.found.map(f=>({...f,ev:files(f.ev)})),checks:Object.fromEntries(Object.entries(r.checks).map(([k,c])=>[k,{...c,ev:files(c.ev)}])),
  settings:r.settings.map(({text,...s})=>s),sw:r.sw.map(x=>[x[0],x[1],'','',x[4],swGroups(x)]),
  parts:r.parts&&{...r.parts,words:r.parts.words.map(w=>[w[0],w[1],[],w[3]]),list:r.parts.list.map(p=>({...p,cmds:[],log:[],ev:files(p.ev)}))}}}
export function slimRecording(x){if(x.failed||x.slim)return x;const by=new Map;for(const p of x.programs){const k=p.command.split(' ')[0],o=by.get(k);if(o){o.times+=p.times;o.first=Math.min(o.first,p.first)}else by.set(k,{command:k,times:p.times,first:p.first})}
 return{...x,slim:true,programs:[...by.values()],later:x.later&&{...x.later,found:x.later.found.map(f=>({...f,ev:files(f.ev)}))}}}
