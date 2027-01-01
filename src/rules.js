// Turns raw signs into answers to the rules.
import {APPS} from './knowledge/apps.js';
import {T} from './knowledge/texts.js';
import {DOCS,PARTS,SUBJECT} from './knowledge/purpose.js';
export const known=r=>{const n=r.pkg?.name||'';const p=[r.source,...r.map.slice(0,20).map(f=>f.p)].join(' ');const find=k=>[...APPS].sort((a,b)=>!!b.cli-!!a.cli).find(a=>a[k]?.test(k==='match'?n:p));return(find('match')||find('place'))?.id};
export const appOf=r=>APPS.find(a=>a.id===r.app)||APPS.find(a=>a.id==='other');
export const size=n=>n<1048576?Math.max(1,Math.round(n/1024))+' KB':(n/1048576).toFixed(n<1e7?1:0)+' MB';
export const when=t=>new Date(t).toLocaleString(undefined,{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'});
// the package of the ChatGPT desktop app calls itself “Codex”, which is also the name of OpenAI’s command line
export const label=r=>r.pkg?(r.app==='chatgpt'&&r.pkg.name==='Codex'?'ChatGPT':r.pkg.name)+(r.pkg.version?' '+r.pkg.version:''):r.source;
export const has=(r,...ids)=>ids.filter(i=>r.found.some(f=>f.id===i&&!f.engine));
export const HIDE=['locked','misname','blob','section'];
// the shape of a hidden check, whatever it is called: something sealed, plus the means to open and run it
export const shape=r=>has(r,...HIDE).length&&(has(r,'unlock').length||(r.sig?.decrypt&&r.sig?.run&&has(r,'locked','misname','blob').length&&has(r,'hardware','defences','network','profile').length));
export const probes=r=>has(r,'hardware','defences','network','profile','activity').length;
// findings that a recording showed in action
export const seenIds=rec=>new Set((rec?.signs||[]).flatMap(s=>s.proves));
export const RB=[
 ['No outside party can take control of it',['rce'],['door','weaken'],'No code was seen that runs incoming messages or waits for connections.',['remotectl']],
 ['It has no undisclosed modes',['pattern'],['cover','request','staff'],'No staff-only or hidden mode was recognised.',['hush']],
 ['It does not install itself elsewhere or start unasked',[],['persist','reach'],'It does not add itself to startup or to browsers.',['bridge']],
 ['Its contents can be inspected',['locked','misname','blob','mangled'],['section','odd','wasmx'],'Everything in the app can be opened and recognised.'],
 ['Only what was installed runs',['unlock'],['fetchrun','switches'],'Nothing is unlocked, downloaded or switched on later.'],
 ['It does not identify the computer',['profile'],['pageprint','hardware','network'],'It does not collect the details that single out the machine.',['summit']],
 ['It does not probe security or resist examination',['known'],['warning','defences'],'It leaves antivirus, encryption and analysis tools alone.'],
 ['It does not monitor the user',[],['activity','screen'],'It does not follow keys, mouse, screen or clipboard.',['history','chronicle','skydive','mood']],
 ['It stays out of other programs and private files',[],['programs','secrets'],'It does not list programs or read keys and passwords.',['diffcopies']],
 ['Usage tracking can be refused',[],['tracking'],'No usage or error tracking was recognised.',['diffs','share']],
 ['It credits the free software it uses',[],['credit'],'Every free software package found comes with a licence text or a credits file.'],
 ['It says which companies receive data',['cloaked'],['cloak'],'No tracking or fraud company was recognised behind the supplier’s own addresses.']];
export const ST={bad:['Hidden or unsafe','t3'],did:['Seen, no disclosure found','t3'],ask:['No disclosure found','t2'],told:['Disclosed, limited control',''],job:['Disclosed, under your control',''],part:['Ordinary building block',''],ok:['Nothing found',''],unk:['Could not be checked','']};
// Is this finding hidden, unexplained, disclosed, or only a building block?
const NEVER=['known','summit','cloaked','pattern','rce','locked','misname','blob','mangled','profile'];
const quiet=r=>{if(r.placed)return!!r.quiet;const f=r.found.find(x=>x.id==='activity'),e=f?.ev.filter(x=>!x.eng)||[];return e.length>0&&e.every(x=>/IdleTime|GetLastInputInfo/.test(x.text)&&!/AsyncKey|WindowsHook|EventTap|iohook|RawInput/i.test(x.text))};
const IDLE=['Can measure how long the computer has been idle','It can ask the system how long ago the keyboard or mouse was last used. It does not see which keys were pressed.','Used for “away” status and to choose a quiet moment for updates or background work.'];
export const words=(r,id)=>id==='activity'&&quiet(r)?IDLE:T[id];
export const isQuiet=quiet;
export function place(r,id){if(r.placed?.[id])return r.placed[id];let kind=SUBJECT[id]||id.split(':').pop();if(kind==='activity'&&quiet(r))kind='idle';const f=r.found.find(x=>x.id===id),ev=(f||r.checks?.[id])?.ev||[],own=ev.filter(e=>!e.eng),all=re=>own.length&&own.length>=(f?.files||0)-(ev.length-own.length)&&own.every(e=>re.test(e.text)||re.test(e.path));
 if(NEVER.includes(kind)||(kind==='unlock'&&has(r,...HIDE,'mangled').length))return{at:'bad',basis:kind==='rce'?'No product needs to run whatever it receives.':kind==='known'?'This check was not announced, and its contents were encrypted.':kind==='cloaked'?'The address looks like the supplier’s own and hides who receives the data. This stays so even when the company is named in a document.':kind==='summit'?'It was not announced, and part of its code is encrypted.':kind==='pattern'?'A cover name, a remote switch, the identity of the computer and sending come together in one part.':'The content or purpose of this part is concealed.'};
 if(f?.engine)return{at:'part',basis:'It belongs to the built-in browser engine, which many applications share.'};
 if(kind==='cover')return{at:'ask',basis:'These words were not found on the application’s own screens. What each part can do is listed in the section on cover names.'};
 if(PARTS[kind])return{at:'part',basis:PARTS[kind]};
 if(kind==='unlock')return{at:'part',basis:'Decryption is used for secure connections and sign-in. No locked file was found that it could open.'};
 if(kind==='fetchrun'&&own.length&&own.every(e=>/WebAssembly\.\w+/.test(e.text)&&!/new Function|dlopen|runIn|Script\(|SourceTextModule/.test(e.text)))return{at:'part',basis:'In every example kept, the application loads a compiled part (WebAssembly) in the usual way.'};
 if(kind==='door'&&all(/127\.0\.0\.1|localhost|\.listen\((?:[\w$.]*[pP]ipe|[\w$.]*[sS]ocketPath|cono)|STATUS_CODES\[426\]|node_modules\/(?:ws|node-pty)\//))return{at:'part',basis:'In every example, it listens only inside this computer or belongs to a common library. Sign-in pages work this way.'};
 // a function found inside a disguised file is never treated as disclosed
 const dark=new Set(r.found.filter(x=>['misname','mangled','profile'].includes(x.id)).flatMap(x=>x.ev.map(e=>e.path)));
 if(own.some(e=>dark.has(e.path)))return{at:'ask',basis:'It was found in a file that also shows signs of hiding.'};
 const doc=DOCS[id]||DOCS[r.app+':'+kind],said=r.says?.[kind]||[],line=said.find(x=>x.choice)||said[0];
 if(!doc&&!line)return{at:'ask',basis:'It was not found in the application’s own screen texts, or in the supplier’s documents that were consulted.'};
 const choice=doc?doc[2]:said.some(x=>x.choice);
 return{at:choice?'job':'told',basis:doc?doc[0]:'The application’s own screen texts mention it.',said:line?.text||'',control:doc?doc[1]:choice?'The screen text offers the user a choice.':'No choice for the user was found in the screen texts.',source:doc?[doc[3],doc[4]]:null}}
export const WORST=['bad','did','ask','told','job'];
export function rules(r){const sealed=has(r,...HIDE,'mangled').length;return RB.map(([name,bad,ask,good,ids=[]],i)=>{let b=has(r,...bad),a=has(r,...ask);const c=own(r).filter(x=>x.hit&&ids.includes(x.c[0]));
 if(i===4&&!sealed){a=[...b,...a];b=[]}
 if(i===10&&!r.oss)return{name,st:'unk',links:[],text:'No separate free software packages were visible. They may be merged into the app’s own code.'};
 const all=[...b.map(x=>[x==='known'&&r.app==='claude'?'c-umber':'f-'+x,T[x][0],'bad']),...a.map(x=>['f-'+x,words(r,x)[0],i===10?'ask':place(r,x).at]),...c.map(x=>['c-'+x.c[0],x.c[4],place(r,r.app+':'+x.c[0]).at])],links=all.filter(x=>x[2]!=='part'),parts=all.filter(x=>x[2]==='part');
 const st=WORST.find(s=>links.some(l=>l[2]===s))||(r.closed.length||(sealed&&i!==3&&i!==10)?'unk':'ok');
 return{name,st,links,text:st==='ok'?(parts.length?'Only ordinary building blocks were found.':good):st==='unk'?(sealed&&i!==10?'Nothing was seen, but the unreadable parts could do anything.':'Nothing was seen, but some parts could not be opened.'):''}})}
export const own=r=>appOf(r).checks.map(c=>({c,hit:r.checks?.[r.app+':'+c[0]]}));
// Umber Finch has its own row in the Claude list, so it is not repeated as a card
export const cards=r=>r.found.filter(f=>!(f.id==='known'&&r.app==='claude'));
export const count=(r,l)=>cards(r).filter(f=>f.level===l).length+own(r).filter(x=>x.hit&&x.c[1]===l).length;
export function headline(r){const v=rules(r),n=v.filter(x=>x.st==='bad').length,q=v.filter(x=>x.st==='ask').length;return has(r,'rce').length?'Possible backdoor found':has(r,'known').length?'Known hidden check found':shape(r)||has(r,'pattern').length?'Possible hidden check found':n?`Concerns found on ${n} of ${RB.length} principles`:q?`No hidden check found, ${q} ${q===1?'principle needs':'principles need'} checking`:r.closed.length?'Some of this could not be opened':'No hidden check found'}
// groups are chosen from the words next to a switch, so they are clues and not proof
export const SWG=[['device','Checks on the device or account',/\bumber.?finch|device.?check|finger.?print|machine.?id|attest|serial.?number|not_regulated|trusted.?device|risk|fraud|abuse/i],['watch','Screen, mouse, keyboard or clipboard',/screen.?shot|screen.?captur|captur|clipboard|key.?stroke|\bmouse|pointer|dictation|microphone|computer.?use|\bcu_|chicago/i],['guard','Permissions and protections',/permission|sandbox|bypass|approval|protected|\bedr|antivirus|consent|unattended/i],['track','Usage records and error reports',/telemetry|analytics|event.?logging|datadog|metrics|usage.?probe|tracking/i],['remote','Control from another device or browser',/remote|bridge|dispatch|chrome|browser/i]];
export const swText=x=>[x[1],x[2],x[3]].join(' '),swIn=(x,g)=>g==='all'||(x[5]?(g==='name'?!!x[1]:x[5].includes(g)):g==='name'?!!x[1]:g==='none'?!x[1]&&!x[2]&&!x[3]:SWG.find(y=>y[0]===g)[2].test(swText(x)));
export const swGroups=x=>[...SWG.map(g=>g[0]),'none'].filter(g=>swIn(x,g));
export const swClue=x=>[x[2]&&'Part of the code called “'+x[2]+'”',x[3]&&'Words next to it: “'+x[3]+'”'].filter(Boolean).join('. ')||(x[1]?'':'Only listed. No clue about what it does.');

// what a named part can reach, in plain words
export const CAN={identify:'reads the identity of the computer',watch:'keyboard, mouse, screen or clipboard',send:'sends data',debugger:'uses or notices a debugger',encrypt:'encrypts or decrypts',program:'starts programs',files:'reads files',details:'reads details of the computer',wasm:'runs a compiled part'};
export const covers=r=>(r.parts?.list||[]).filter(p=>p.at!=='request');
export const partCan=p=>p.reach.filter(x=>x!=='wasm').map(x=>CAN[x]+(x==='watch'&&p.byName?', judging by its commands':'')).join('; ')||'Nothing sensitive was seen';
export const partClue=p=>[p.cmds.length&&'Commands: '+p.cmds.slice(0,8).join(', ')+(p.cmds.length>8?' and '+(p.cmds.length-8)+' more':''),p.log[0]&&'Its own message: “'+p.log[0].slice(0,170)+(p.log[0].length>170?'…':'')+'”'].filter(Boolean).join('. ')||'None';
