// Gathers everything a report says, once, so the PDF and the workbook can never disagree.
import {advice} from '../knowledge/advice.js';
import {CASES,CONDUCT} from '../knowledge/cases.js';
import {proof} from '../knowledge/proof.js';
import {LV} from '../knowledge/texts.js';
import {explain} from '../knowledge/fields.js';
import {traffic} from './traffic.js';
import {network} from '../record/owners.js';
import {CHECKED} from '../knowledge/purpose.js';
import {appOf,cards,has,label,own,place,rules,shape,size,words,RB,ST,SWG,swClue,swIn,WORST,covers} from '../rules.js';

const WORD=['','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten'],HONEST={conf:'Confirmed',rep:'Reported',over:'Overstated',open:'Not proven',ctx:'In fairness'};
export const date=t=>new Date(t).toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'});
export const moment=t=>date(t)+', '+new Date(t).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'});
export const level=l=>LV[l];
const low=s=>s[0].toLowerCase()+s.slice(1),n=x=>Number(x).toLocaleString('en-GB'),join=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' and '+a.at(-1);

// one short look at a single program is not enough to say that an app studies the others
// readable examples from the application’s own code come first, shared browser parts and fragments last
const readable=ev=>{const rank=e=>(new RegExp('^[^/]*/(?:'+['claude-desktop','ChatGPT','chatgpt'].join('|')+')$').test(e.path)?1:0)+((e.text.match(/[A-Za-z]{5,}/g)||[]).join('').length<e.text.length*.3?2:0);return[...ev].sort((a,b)=>rank(a)-rank(b))};
const clean=x=>x&&{...x,signs:x.signs.filter(s=>!(s.id==='others'&&s.times<2)),addresses:x.addresses.map(a=>{const net=!a.names?.length&&a.place==='internet'&&a.port!==53?network(a.to):'';return{...a,whose:a.whose==='Unknown'&&net?net:a.whose==='The maker'?'The supplier':a.whose,name:a.names?.[0]||'',note:a.port===22?'Secure session with a server (SSH), normally one that the user set up':net?'Owner known from the address range':a.names?.length&&!a.sure?'Name matched from the address, so it may be shared':''}})};

// The public edition leaves out everything that belongs to the person or the computer: folders, names,
// commands, own servers and examples. The findings and results stay the same.
function anonymous(r,x){const tidy=x&&{...x,signs:x.signs.map(s=>({...s,examples:[]})),note:null,
  addresses:x.addresses.filter(a=>a.place==='internet'&&a.port!==22&&!/Unknown/.test(a.whose)).map(a=>({...a,name:a.name||a.whose+' network'})),others:x.addresses.filter(a=>a.place!=='here'&&a.port!==53&&(a.place!=='internet'||a.port===22||/Unknown/.test(a.whose))).length,
  asked:x.asked.filter(a=>/(?:^|\.)(?:anthropic|claude|openai|chatgpt|oaistatic|oaiusercontent|claudeusercontent|google|googleapis|gvt1|gstatic|sentry|datadoghq|statsig|statsigapi|featuregates)\.(?:com|ai|io|net|org)$/.test(a.name)),
  programs:Object.values(x.programs.reduce((o,p)=>{const k=p.command.split(' ')[0].split('/').pop();(o[k]??={command:k,times:0}).times+=p.times;return o},{}))};
 if(tidy?.flows)tidy.flow=traffic(x,true);return[{...r,folder:'',cache:null,prints:r.prints?.map(x=>({...x,detail:''})),traces:r.traces&&{...r.traces,dir:'',files:r.traces.files.map(f=>({...f})),lines:r.traces.lines.map(l=>({file:l.file,text:''}))}},tidy]}

export function content(r,change,recording=null,about={}){
 // the names of the fields say nothing about the reader, so the public edition keeps them
 const sent=(r.cache?.services||[]).filter(s=>s.names?.length>5).map(s=>({service:s.service,address:s.address,script:!!Object.keys(s.means||{}).length,starts:s.starts||[],ruleFirst:!!s.titled&&(s.starts||[]).some(x=>x.title&&x.first&&x.first<s.titled.last),...explain(s.names,s.means)}));
 let rec=clean(recording);if(about.public)[r,rec]=anonymous(r,rec);
 if(rec&&!about.public)rec.flow=traffic(rec);const app=appOf(r),signs=rec?.signs||[],same=id=>id.replace(/^claudecode:/,'claude:').replace(/^codex:/,'chatgpt:'),by=id=>signs.filter(s=>s.proves.includes(id)||s.proves.includes(same(id)));
 const make=(id,x)=>{const[prove,clear]=proof(id),[matter,action,owner]=advice(id==='activity'&&words(r,id)[0].includes('idle')?'idle':id),seen=by(id);return{id,...x,ev:readable(x.ev),prove,clear,matter,action,owner,seen,...place(r,id)}};
 let findings=[...own(r).filter(x=>x.hit).map(({c,hit})=>make(r.app+':'+c[0],{level:c[1],title:c[4],text:c[5],reason:'',files:hit.files,ev:hit.ev})),
  ...cards(r).map(f=>make(f.id,{level:f.level,title:words(r,f.id)[0]+(f.engine?' (only in the built-in browser engine, which many applications share)':''),text:words(r,f.id)[1],reason:words(r,f.id)[2],engine:f.engine,files:f.files,ev:f.ev}))];
 // the same point is reported once: the app’s own entry replaces the general one
 for(const[general,special]of[['switches','remote'],['tracking','usage'],['reach','bridge']]){const a=findings.find(f=>f.id===general),b=findings.find(f=>f.id===r.app+':'+special);if(a&&b){b.level=Math.max(a.level,b.level);b.reason||=a.reason;b.files=Math.max(a.files,b.files);b.ev=readable([...b.ev,...a.ev]);b.seen=[...new Set([...b.seen,...a.seen])];findings=findings.filter(f=>f!==a)}}
 // something the recording showed, although nothing in the files pointed to it
 for(const s of signs)if(s.id!=='media'&&!findings.some(f=>s.proves.includes(f.id)))findings.push({id:'seen:'+s.id,level:2,title:s.title,text:'The recording showed this. Nothing in the files that were read had pointed to it.',reason:s.reason,files:0,ev:s.examples.map(e=>({path:'Recording',text:e})),prove:'It happens again while nobody uses the application, and its purpose is not given.',clear:'It happens only after an action by the user.',matter:'',action:'Record the application again and compare when this happens.',owner:'Security',seen:[s],at:'ask',basis:'No finding in the files explains it.'});
 const answers=rules(r).map((x,i)=>{const ids=x.links.map(([l])=>l.startsWith('c-')?r.app+':'+l.slice(2):l.slice(2)),caught=signs.filter(s=>s.proves.some(p=>ids.includes(p)||[...RB[i][1],...RB[i][2]].includes(p))),st=x.st==='ask'&&caught.length||/^(?:ok|unk)$/.test(x.st)&&caught.length?'did':x.st;
  return{name:x.name,state:st,answer:ST[st][0],why:[caught.length&&'Seen: '+join(caught.map(s=>low(s.title)))+'.',x.links.length?(caught.length?'Capabilities: ':'')+x.links.map(l=>l[1]).join('. ')+'.':!caught.length&&x.text].filter(Boolean).join(' '),bad:RB[i][1]}});
 const count=s=>answers.filter(x=>x.state===s).length,num=Object.fromEntries([...WORST,'ok','unk'].map(s=>[s,count(s)]));
 for(const f of findings)f.status=f.at==='ask'&&f.seen.length?'did':f.at;
 const RANK={bad:0,did:1,ask:2,told:3,job:4,part:5};findings.sort((a,b)=>RANK[a.status]-RANK[b.status]||b.level-a.level);
 const main=findings.filter(f=>f.status!=='part').map((f,i)=>({...f,ref:'F-'+String(i+1).padStart(2,'0')})),minor=findings.filter(f=>f.status==='part'),kinds=Object.fromEntries(WORST.map(s=>[s,main.filter(f=>f.status===s)])),unsaid=[...kinds.did,...kinds.ask];
 const hidden=has(r,'known','pattern').length||shape(r),grade=has(r,'rce').length||hidden||num.bad?'Action needed':unsaid.length?'No hidden check found, points to verify':num.unk?'Partly checked':'No hidden check found';
 const full=!!(rec?.full&&rec.started),version=app.versions[r.pkg?.version]||'',name=label(r),traces=r.traces,groups=SWG.map(([id,title])=>({title,count:r.sw.filter(x=>swIn(x,id)).length}));

 const verdict=has(r,'rce').length?`${name} contains code that can run instructions sent to it. This is how a backdoor works. It should not be used for confidential work until that code has been reviewed.`
  :has(r,'known').length?`${name} contains Umber Finch, the hidden device check found in December 2026. It was encrypted and not announced. The application should be updated.`
  :has(r,'cloaked').length&&num.bad===1?`${name} is set up to use ${join([...new Set(r.outside.filter(x=>x.sure>1).map(x=>x.service))])}, an outside company that ${r.outside.find(x=>x.sure>1).what}, under an address that looks like the supplier’s own. ${unsaid.length?`${WORD[unsaid.length]||unsaid.length} more ${unsaid.length===1?'point is':'points are'} not explained.`:''}`.trim()
  :has(r,'pattern').length?`${name} contains a part that works like a hidden check: ${join(covers(r).filter(p=>p.at==='check').map(p=>'“'+p.n+'”'))}. It should be examined before further use.`
  :hidden?`${name} contains a sealed part and the means to unlock and run it. This is the pattern of a hidden function, and it should be examined.`
  :num.bad?`Concerns were found on ${num.bad} of the ${answers.length} principles. They should be examined before the application is used for confidential work.`
  :`No hidden check was found in ${name}${num.unk?', although some parts could not be checked':''}. ${unsaid.length?`${unsaid.length===1?'One point is':`${WORD[unsaid.length]||unsaid.length} points are`} not explained on its screens or in the supplier’s documents that were consulted${covers(r).length?`, and ${covers(r).length} parts carry cover names`:''}.`:main.length?'Everything it was found able to do is disclosed.':''}`.trim();
 const actions=[];if(!full)actions.push({action:'Close the application and record it again for at least 10 minutes, so that its start and every file it opens are covered.',owner:'IT',when:'Next',refs:[]});
 // functions that are disclosed and under the user’s control need care in use, not an investigation
 for(const f of main.filter(f=>f.owner!=='None'&&f.status!=='job')){const a=actions.find(a=>a.action===f.action||(/^Record the application/.test(f.action)&&/record it again/.test(a.action)));if(a){a.refs.push(f.ref);continue}actions.push({action:f.action,owner:f.owner,when:f.status==='bad'?'Before further use':f.status==='did'||f.level===3?'Next':'Routine',refs:[f.ref]})}
 if(kinds.job.length)actions.push({action:'Keep the approval prompts on, and switch off the disclosed functions that are not needed.',owner:'User',when:'Routine',refs:kinds.job.map(f=>f.ref)});
 const ORDER={'Before further use':0,Next:1,Routine:2};actions.sort((a,b)=>ORDER[a.when]-ORDER[b.when]);
 const d=new Date(r.id),p=x=>String(x).padStart(2,'0');
 return{r,app,change,rec,full,about,name,grade,verdict,actions,num,version,outside:r.outside||[],sent,cache:r.cache||null,dns:r.dns||null,covers:covers(r),veiled:r.parts?.veiled||[],odd:r.parts?.words||[],findings:main,minor,kinds,unsaid,checked:CHECKED,rules:answers,groups,traces,
  reference:`XR-${(r.app==='other'?r.pkg?.name||r.source:r.app).toUpperCase().replace(/[^A-Z0-9]+/g,'').slice(0,12)}-${d.getFullYear()}${p(d.getMonth()+1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}`,
  date:date(r.id),moment:moment(r.id),size:size(r.bytes),missing:own(r).filter(x=>!x.hit).map(x=>x.c[4]),named:r.sw.filter(x=>x[1]).length,noclue:r.sw.filter(x=>swIn(x,'none')).length,
  titleOf:id=>(id.includes(':')?app.checks.find(c=>c[0]===id.split(':')[1])?.[4]:words(r,id)?.[0])||id,
  cases:(CASES[r.app]||[]).map(c=>({...c,about:c.rules.map(i=>CONDUCT[i]),claims:c.claims.map(([k,text,source,url])=>({kind:HONEST[k]||k,text,source,url}))})),publicSafe:!!about.public}}
export{swClue,size,join};
