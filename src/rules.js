// Turns raw signs into answers to the eleven rules.
import {APPS} from './knowledge/apps.js';
import {T} from './knowledge/texts.js';
export const known=r=>{const n=r.pkg?.name||'';if(/claude-code|^@openai\/codex/i.test(n))return'other';const p=[r.source,...r.map.slice(0,20).map(f=>f.p)].join(' ');return(APPS.find(a=>a.match?.test(n))||APPS.find(a=>a.place?.test(p)))?.id};
export const appOf=r=>APPS.find(a=>a.id===r.app)||APPS[2];
export const size=n=>n<1048576?Math.max(1,Math.round(n/1024))+' KB':(n/1048576).toFixed(n<1e7?1:0)+' MB';
export const when=t=>new Date(t).toLocaleString(undefined,{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'});
export const label=r=>r.pkg?r.pkg.name+(r.pkg.version?' '+r.pkg.version:''):r.source;
export const has=(r,...ids)=>ids.filter(i=>r.found.some(f=>f.id===i&&!f.engine));
export const HIDE=['locked','misname','blob','section'];
// the shape of a hidden check, whatever it is called: something sealed, plus the means to open and run it
export const shape=r=>has(r,...HIDE).length&&(has(r,'unlock').length||(r.sig?.decrypt&&r.sig?.run&&has(r,'locked','misname','blob').length&&has(r,'hardware','defences','network','profile').length));
export const probes=r=>has(r,'hardware','defences','network','profile','activity').length;
// findings that a recording showed in action
export const seenIds=rec=>new Set((rec?.signs||[]).flatMap(s=>s.proves));
export const RB=[
 ['No outside party can take control of it',['rce'],['door','weaken'],'No code was seen that runs incoming messages or waits for connections.',['remotectl']],
 ['It has no undisclosed modes',[],['staff'],'No staff-only or hidden mode was recognised.'],
 ['It does not install itself elsewhere or start unasked',[],['persist','reach'],'It does not add itself to startup or to browsers.',['bridge']],
 ['Its contents can be inspected',['locked','misname','blob','mangled'],['section','odd','wasmx'],'Everything in the app can be opened and recognised.'],
 ['Only what was installed runs',['unlock'],['fetchrun','switches'],'Nothing is unlocked, downloaded or switched on later.'],
 ['It does not identify the computer',['profile'],['hardware','network'],'It does not collect the details that single out the machine.'],
 ['It does not probe security or resist examination',['known'],['defences'],'It leaves antivirus, encryption and analysis tools alone.'],
 ['It does not monitor the user',[],['activity','screen'],'It does not follow keys, mouse, screen or clipboard.',['history','chronicle','skydive']],
 ['It stays out of other programs and private files',[],['programs','secrets'],'It does not list programs or read keys and passwords.'],
 ['Usage tracking can be refused',[],['tracking'],'No usage or error tracking was recognised.'],
 ['It credits the free software it uses',[],['credit'],'Every free software package found comes with a licence text or a credits file.']];
export const ST={bad:['Concern found','t3'],ask:['Possible, not proven','t2'],did:['Seen in use','t3'],ok:['No concern found',''],unk:['Could not be checked','']};
export function rules(r){const sealed=has(r,...HIDE,'mangled').length;return RB.map(([name,bad,ask,good,ids=[]],i)=>{let b=has(r,...bad),a=has(r,...ask);const c=own(r).filter(x=>x.hit&&ids.includes(x.c[0]));
 if(i===4&&!sealed){a=[...b,...a];b=[]}
 if(i===10&&!r.oss)return{name,st:'unk',links:[],text:'No separate free software packages were visible. They may be merged into the app’s own code.'};
 const st=b.length?'bad':a.length||c.length?'ask':r.closed.length||(sealed&&i!==3&&i!==10)?'unk':'ok';
 return{name,st,links:[...b,...a].map(x=>[x==='known'&&r.app==='claude'?'c-umber':'f-'+x,T[x][0]]).concat(c.map(x=>['c-'+x.c[0],x.c[4]])),text:st==='ok'?good:st==='unk'?(sealed&&i!==10?'Nothing was seen, but the unreadable parts could do anything.':'Nothing was seen, but some parts could not be opened.'):''}})}
export const own=r=>appOf(r).checks.map(c=>({c,hit:r.checks?.[r.app+':'+c[0]]}));
// Umber Finch has its own row in the Claude list, so it is not repeated as a card
export const cards=r=>r.found.filter(f=>!(f.id==='known'&&r.app==='claude'));
export const count=(r,l)=>cards(r).filter(f=>f.level===l).length+own(r).filter(x=>x.hit&&x.c[1]===l).length;
export function headline(r){const v=rules(r),n=v.filter(x=>x.st==='bad').length,q=v.filter(x=>x.st==='ask').length;return has(r,'rce').length?'Possible backdoor found':has(r,'known').length?'Known hidden check found':shape(r)?'Possible hidden check found':n?`Concerns found on ${n} of ${RB.length} principles`:q?`No confirmed concern, ${q} ${q===1?'point needs':'points need'} follow-up`:r.closed.length?'Some of this could not be opened':'No concern found'}
// groups are chosen from the words next to a switch, so they are clues and not proof
export const SWG=[['device','Checks on the device or account',/\bumber.?finch|device.?check|finger.?print|machine.?id|attest|serial.?number|not_regulated|trusted.?device|risk|fraud|abuse/i],['watch','Screen, mouse, keyboard or clipboard',/screen.?shot|screen.?captur|captur|clipboard|key.?stroke|\bmouse|pointer|dictation|microphone|computer.?use|\bcu_|chicago/i],['guard','Permissions and protections',/permission|sandbox|bypass|approval|protected|\bedr|antivirus|consent|unattended/i],['track','Usage records and error reports',/telemetry|analytics|event.?logging|datadog|metrics|usage.?probe|tracking/i],['remote','Control from another device or browser',/remote|bridge|dispatch|chrome|browser/i]];
export const swText=x=>[x[1],x[2],x[3]].join(' '),swIn=(x,g)=>g==='all'||(g==='name'?!!x[1]:g==='none'?!x[1]&&!x[2]&&!x[3]:SWG.find(y=>y[0]===g)[2].test(swText(x)));
export const swClue=x=>[x[2]&&'Part of the code called “'+x[2]+'”',x[3]&&'Words next to it: “'+x[3]+'”'].filter(Boolean).join('. ')||(x[1]?'':'Only listed. No clue about what it does.');
