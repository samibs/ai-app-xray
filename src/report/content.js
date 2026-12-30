// Gathers everything a report says, once, so the PDF and the workbook can never disagree.
import {advice} from '../knowledge/advice.js';
import {CASES,CONDUCT} from '../knowledge/cases.js';
import {proof} from '../knowledge/proof.js';
import {LV,T} from '../knowledge/texts.js';
import {network} from '../record/owners.js';
import {appOf,cards,has,label,own,rules,shape,size,RB,ST,SWG,swClue,swIn} from '../rules.js';

const HONEST={conf:'Confirmed',rep:'Reported',over:'Overstated',open:'Not proven',ctx:'In fairness'};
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
 return[{...r,folder:'',traces:r.traces&&{...r.traces,dir:'',files:r.traces.files.map(f=>({...f})),lines:r.traces.lines.map(l=>({file:l.file,text:''}))}},tidy]}

export function content(r,change,recording=null,about={}){
 let rec=clean(recording);if(about.public)[r,rec]=anonymous(r,rec);
 const app=appOf(r),signs=rec?.signs||[],by=id=>signs.filter(s=>s.proves.includes(id));
 const make=(id,x)=>{const[prove,clear]=proof(id),[matter,action,owner]=advice(id),seen=by(id);return{id,...x,ev:readable(x.ev),prove,clear,matter,action,owner,seen}};
 let findings=[...own(r).filter(x=>x.hit).map(({c,hit})=>make(r.app+':'+c[0],{level:c[1],title:c[4],text:c[5],reason:'',files:hit.files,ev:hit.ev})),
  ...cards(r).map(f=>make(f.id,{level:f.level,title:T[f.id][0]+(f.engine?' (only in the built-in browser engine, which many applications share)':''),text:T[f.id][1],reason:T[f.id][2],engine:f.engine,files:f.files,ev:f.ev}))];
 // the same point is reported once: the app’s own entry replaces the general one
 for(const[general,special]of[['switches','remote'],['tracking','usage'],['reach','bridge']]){const a=findings.find(f=>f.id===general),b=findings.find(f=>f.id===r.app+':'+special);if(a&&b){b.level=Math.max(a.level,b.level);b.reason||=a.reason;b.files=Math.max(a.files,b.files);b.ev=readable([...b.ev,...a.ev]);b.seen=[...new Set([...b.seen,...a.seen])];findings=findings.filter(f=>f!==a)}}
 const answers=rules(r).map((x,i)=>{const ids=x.links.map(([l])=>l.startsWith('c-')?r.app+':'+l.slice(2):l.slice(2)),caught=signs.filter(s=>s.proves.some(p=>ids.includes(p)||[...RB[i][1],...RB[i][2]].includes(p))),st=x.st!=='bad'&&caught.length?'did':x.st;
  return{name:x.name,state:st,answer:ST[st][0],why:[caught.length&&'Seen: '+join(caught.map(s=>low(s.title)))+'.',x.links.length?(caught.length?'Capabilities: ':'')+x.links.map(l=>l[1]).join('. ')+'.':!caught.length&&x.text].filter(Boolean).join(' '),bad:RB[i][1]}});
 const count=s=>answers.filter(x=>x.state===s).length,num={bad:count('bad'),did:count('did'),ask:count('ask'),ok:count('ok'),unk:count('unk')},broken=new Set(answers.filter(x=>x.state==='bad').flatMap(x=>x.bad));
 for(const f of findings)f.status=broken.has(f.id)||f.id==='claude:umber'?'bad':f.seen.length?'did':'ask';
 const RANK={bad:0,did:1,ask:2};findings.sort((a,b)=>RANK[a.status]-RANK[b.status]||b.level-a.level);
 const main=findings.filter(f=>f.level>1||f.status!=='ask').map((f,i)=>({...f,ref:'F-'+String(i+1).padStart(2,'0')})),minor=findings.filter(f=>f.level===1&&f.status==='ask');
 const hidden=has(r,'known').length||shape(r),grade=has(r,'rce').length||hidden||num.bad?'Action needed':num.did||num.ask?'Follow-up recommended':num.unk?'Partly checked':'No concern found';
 const full=!!(rec?.full&&rec.started),version=app.versions[r.pkg?.version]||'',name=label(r),traces=r.traces,groups=SWG.map(([id,title])=>({title,count:r.sw.filter(x=>swIn(x,id)).length}));

 const verdict=has(r,'rce').length?`${name} contains code that can run instructions sent to it. This is how a backdoor works. It should not be used for confidential work until that code has been reviewed.`
  :has(r,'known').length?`${name} contains Umber Finch, the hidden device check found in December 2026. The application should be updated.`
  :hidden?`${name} contains a sealed part and the means to unlock and run it. This is the pattern of a hidden function, and it should be examined.`
  :num.bad?`Concerns were found on ${num.bad} of the ${answers.length} principles. They should be examined before the application is used for confidential work.`
  :num.did||num.ask?`No backdoor and no known hidden check was found in ${name}. ${num.did+num.ask} of the ${answers.length} principles still need follow-up, because the application is able to do things that its files alone cannot explain.`
  :`No concern was found in ${name}${num.unk?', but some parts could not be checked':''}.`;
 const points=[];
 for(const f of main.filter(f=>f.status==='bad').slice(0,3))points.push(['Concern',f.title+'. '+f.matter]);
 if(rec)points.push(['Observed behaviour',signs.length?`During the recording, the application ${join(signs.map(s=>low(s.title)))}.`:`Nothing on the watch list was seen during the recording.${full?'':' The application was already open and was watched in the quick view, so short actions and its start are not covered.'}`]);
 else points.push(['Observed behaviour','The application was not recorded, so this report covers what it is able to do and not what it does.']);
 if(traces)points.push(['Umber Finch on this computer',traces.verdict]);
 if(r.sw.length)points.push(['Remote control of features',`The supplier can switch ${n(r.sw.length)} settings from its own servers, without an update. Most are ordinary tests or safety stops.`]);
 if(change)points.push(['Change since the last assessment',`Compared with ${change.from.label}: ${n(change.signs.added.length)} new and ${n(change.signs.gone.length)} removed findings, ${n(change.switches.added.length)} new and ${n(change.switches.gone.length)} removed remote features.`]);
 const actions=[];if(!full)actions.push({action:'Close the application and record it again for at least 10 minutes, so that its start and every file it opens are covered.',owner:'IT',when:'Next',refs:[]});
 for(const f of main.filter(f=>f.owner!=='None')){const a=actions.find(a=>a.action===f.action||(/^Record the application/.test(f.action)&&/record it again/.test(a.action)));if(a){a.refs.push(f.ref);continue}actions.push({action:f.action,owner:f.owner,when:f.status==='bad'?'Before further use':f.status==='did'||f.level===3?'Next':'Routine',refs:[f.ref]})}
 const ORDER={'Before further use':0,Next:1,Routine:2};actions.sort((a,b)=>ORDER[a.when]-ORDER[b.when]);
 const d=new Date(r.id),p=x=>String(x).padStart(2,'0');
 return{r,app,change,rec,full,about,name,grade,verdict,points,actions,num,version,findings:main,minor,rules:answers,groups,traces,
  reference:`XR-${(r.app==='other'?r.pkg?.name||r.source:r.app).toUpperCase().replace(/[^A-Z0-9]+/g,'').slice(0,12)}-${d.getFullYear()}${p(d.getMonth()+1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}`,
  date:date(r.id),moment:moment(r.id),size:size(r.bytes),missing:own(r).filter(x=>!x.hit).map(x=>x.c[4]),named:r.sw.filter(x=>x[1]).length,noclue:r.sw.filter(x=>swIn(x,'none')).length,
  cases:(CASES[r.app]||[]).map(c=>({...c,about:c.rules.map(i=>CONDUCT[i]),claims:c.claims.map(([k,text,source,url])=>({kind:HONEST[k]||k,text,source,url}))})),publicSafe:!!about.public}}
export{swClue,size,join};
