// Watches an app for some minutes and notes what it does by itself: files, programs and addresses.
// It never looks inside messages or files.
import {spawn} from 'node:child_process';
import {accessSync,constants,mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {lookup} from 'node:dns/promises';
import {createInterface} from 'node:readline';
import os from 'node:os';
import path from 'node:path';
import {ask,flows} from './amount.js';
import {netlog} from './netlog.js';
import {amounts,home,local,members,openFiles,processes,sockets} from './proc.js';
import {byHost,KNOWN} from '../knowledge/outside.js';
import {few,follow} from '../outside.js';
import {network} from './owners.js';
import {ADDRESSES,COMMON,FILES,OWNERS,PROGRAMS,REFUSED} from './signs.js';
import {reader} from './strace.js';

const wait=ms=>new Promise(r=>setTimeout(r,ms)),LIMIT=20000;
const which=n=>(process.env.PATH||'').split(':').filter(Boolean).map(d=>path.join(d,n)).find(f=>{try{accessSync(f,constants.X_OK);return true}catch{return false}});
export const clock=s=>s<60?`${s} second${s===1?'':'s'}`:`${Math.floor(s/60)} minute${s<120?'':'s'}${s%60?` ${s%60} seconds`:''}`;
export const hide=s=>s.replace(/((?:token|secret|passw(?:or)?d|api[_-]?key|auth\w*|bearer|cookie)["']?\s*[=: ]\s*["']?)[^\s"']+/gi,'$1…').replace(/\b(?=\w*\d)(?=\w*[A-Za-z])[\w-]{32,}\b/g,'…');
const writes=(pid,f)=>{try{return/^flags:\s*\d*[12]$/m.test(readFileSync(`/proc/${pid}/fdinfo/${f}`,'utf8'))}catch{return false}};

export async function record(app,{minutes=10,every=200,say=()=>{},progress=()=>{},stop,env=process.env,args=[]}={}){
 if(process.platform!=='linux')throw Error('Recording works on Linux only for now.');
 const folder=app.bin===app.path?path.dirname(app.path):app.path,files=new Map,programs=new Map,addresses=new Map,waiting=new Map,asked=new Map,own=new Set,counted=new Map,nets=new Map,meter=which('ss');
 // a protected program hides its path, but not the name it was started with. Helper parts carry --type=
 const isMain=p=>(p.exe===app.bin||(!p.exe&&p.args[0]===app.bin))&&!p.args.some(a=>a.startsWith('--type=')),before=members(processes(),folder),running=before.some(isMain),old=new Set(before.map(p=>p.pid));
 const tmp=mkdtempSync(path.join(os.tmpdir(),'xray-rec-')),logFile=path.join(tmp,'net.json');let child=null,full=false,t0=Date.now(),lines=0,blocked=new Set,busy=null,failed='',said='',refusal='',refused='';
 const at=()=>Math.round((Date.now()-t0)/1000);
 const note=(map,key,make)=>{let e=map.get(key);if(!e){if(map.size>=LIMIT)return null;map.set(key,e={times:0,first:at(),...make()})}e.times++;return e};
 const program=(exe,argv)=>{if(exe.startsWith(folder+'/')||exe==='/proc/self/exe')return;
  // the tool that makes the terminal, and the shell it uses for that, belong to this program and not to the app
  if(app.terminal&&(/\/script$/.test(exe)||(argv[1]==='-c'&&argv[2]?.includes(app.bin))))return;note(programs,hide([exe,...argv.slice(1)].join(' ')).slice(0,300),()=>({exe}))};
 const address=(to,port,kind)=>note(addresses,to+' '+port,()=>({to,port,kind}));
 const connection=(ino,to,port,kind)=>{const o=nets.get(ino);if(o?.to===to&&o.port===port)return o;if(o)nets.set(ino+' '+nets.size,o);const n={to,port,kind,name:'',first:at(),sent:0,received:0,own:0};nets.set(ino,n);return n};
 const measure=async()=>{const all=meter&&await ask(meter);if(all)for(const[ino,a]of all){const n=nets.get(ino);if(n){n.seen=true;n.sent=Math.max(n.sent,a.sent);n.received=Math.max(n.received,a.received)}}};
 const seen=reader(e=>{lines++;if(e.pid)own.add(e.pid);
  if(e.type==='file'&&e.ok&&e.path[0]==='/'){const f=note(files,e.path,()=>({write:false}));if(f&&e.write)f.write=true}
  else if(e.type==='name')note(asked,e.name,()=>({}));
  else if(e.type==='program')program(e.exe,e.args);
  else if(e.type==='address'){address(e.to,e.port,e.kind);if(e.ino)connection(e.ino,e.to,e.port,e.kind)}
  else if(e.type==='sent'){const n=nets.get(e.ino);if(n){n.own+=e.bytes;if(e.bytes<100)n.small=(n.small||0)+e.bytes;n.sent=Math.max(n.sent,n.own);if(e.wanted&&!n.name)n.name=e.wanted}}});

 async function start(traced,log){said='';
  const flags=[...(log&&!app.terminal?['--log-net-log='+logFile]:[]),...args],e={...env,...(app.terminal?{TERM:'xterm-256color'}:{})};delete e.ELECTRON_RUN_AS_NODE;
  // an app can behave differently when it notices an automatic test, so these hints are taken away
  for(const k of Object.keys(e))if(/^(?:CI$|GITHUB_|RUNNER_|ACTIONS_)/.test(k))delete e[k];
  if(app.terminal&&!which('script'))throw Error('A program for the command line needs the tool “script”, which makes a terminal for it.');
  const quote=s=>"'"+s.replaceAll("'","'\\''")+"'",target=app.terminal?[which('script'),'-qfec',[app.bin,...flags].map(quote).join(' '),'/dev/null']:[app.bin,...flags];
  const cmd=traced?[which('strace'),'-f','-qq','-y','-s','4096','--seccomp-bpf','-e','trace=open,openat,openat2,execve,connect,sendto,sendmmsg','-e','signal=none',...target]:target;
  child=spawn(cmd[0],cmd.slice(1),{stdio:[app.terminal?'pipe':'ignore','ignore','pipe'],env:e,detached:true,cwd:os.homedir()});let gone=false;child.on('error',x=>{gone=true;failed=x.message});child.on('exit',()=>gone=true);
  createInterface({input:child.stderr}).on('line',l=>{if(/refus/i.test(l)&&!/^(?:\[pid|\d+ )/.test(l)&&!/ECONNREFUSED|ERR_/.test(l))said=l.trim().slice(0,240);if(traced)seen(l)});
  for(let i=0;i<40;i++){await wait(200);if(gone&&!members(processes(),folder).some(p=>isMain(p)&&!old.has(p.pid)))return false;if(i>=25&&members(processes(),folder).some(p=>isMain(p)&&!old.has(p.pid)))return true}
  return members(processes(),folder).some(p=>isMain(p)&&!old.has(p.pid))}
 // some apps refuse to start with a network log. That is worth telling, and it is respected
 async function attempt(traced){for(const log of app.terminal?[false]:[true,false]){t0=Date.now();if(await start(traced,log)){if(!log&&refusal)refused=refusal;return true}refusal=log?said||refusal:refusal;await close();for(const m of[files,programs,addresses,asked,nets])m.clear();lines=0;own.clear()}return false}
 async function close(){const mine=()=>members(processes(),folder).filter(p=>!old.has(p.pid));const first=mine().filter(isMain).sort((a,b)=>+a.born-b.born)[0];
  try{if(first)process.kill(first.pid,'SIGTERM')}catch{}for(let i=0;i<40&&mine().length;i++)await wait(200);for(const p of mine())try{process.kill(p.pid,'SIGKILL')}catch{}try{if(child?.exitCode===null)child.kill('SIGKILL')}catch{}await wait(200)}

 try{
  if(!running){
   if(which('strace')){say('Starting the app. It may be slower than usual.');full=await attempt(true);if(!full)say('The app does not start in the full view, so the quick view is used.')}
   if(!full&&!await attempt(false))throw Error('The app did not start.'+(said||failed?' '+(said||failed):''))
  }else t0=Date.now();
  const end=t0+minutes*60000,opened=new Map;let metering=null,total={read:0,written:0};
  while(Date.now()<end&&!stop?.aborted){const now=Date.now(),mem=members(processes(),folder);if(!mem.some(isMain)){busy='The app was closed before the time was up.';break}
   const table=sockets();
   for(const p of mem){own.add(p.pid);const k=p.pid+':'+p.born;if(p.exe&&p.args.length&&!counted.has(k+p.exe)){counted.set(k+p.exe,1);if(!full&&!(running&&old.has(p.pid)))program(p.exe,p.args)}
    const a=amounts(p.pid);if(a){const b=opened.get(k+':io')||(old.has(p.pid)?a:{read:0,written:0});total.read+=Math.max(0,a.read-b.read);total.written+=Math.max(0,a.written-b.written);opened.set(k+':io',a)}
    const list=openFiles(p.pid);if(!list){blocked.add(k);continue}
    const was=opened.get(k)||new Set,is=new Set;list.forEach((f,i)=>{is.add(f);if(was.has(f))return;const s=/^socket:\[(\d+)\]$/.exec(f);if(s){const n=table.get(s[1]);if(!n){is.delete(f);return}if(n.waits)note(waiting,n.from+' '+n.own,()=>({from:n.from,port:n.own}));else if(n.port&&!full){address(n.to,n.port,n.kind);connection(s[1],n.to,n.port,n.kind)}}
     else if(!full&&f[0]==='/'){const e=note(files,f.replace(/ \(deleted\)$/,''),()=>({write:false}));if(e&&writes(p.pid,i))e.write=true}});opened.set(k,is)}
   if(!metering)metering=measure().finally(()=>metering=null);
   progress({left:Math.max(0,Math.round((end-Date.now())/1000)),files:files.size,addresses:addresses.size});await wait(Math.max(20,every-(Date.now()-now)))}
  await measure();const seconds=at();let log={worked:false,urls:[],ips:new Set};
  if(!running){say('Closing the app.');await close();log=await netlog(logFile)}
  return finish({seconds,total,log})
 }finally{if(!running&&child)await close();rmSync(tmp,{recursive:true,force:true})}

 function finish({seconds,total,log}){const signs=new Map;
  const add=([id,title,reason,proves],text,e)=>{let s=signs.get(id);if(!s)signs.set(id,s={id,title,reason,proves,times:0,first:e.first??null,examples:[]});s.times+=e.times;if(e.first!=null&&(s.first==null||e.first<s.first))s.first=e.first;if(s.examples.length<12&&!s.examples.includes(text))s.examples.push(text)};
  const PART={cmdline:'what they were started with',environ:'their private settings',exe:'where they are installed',stat:'their state',status:'their state',maps:'their memory layout',fd:'their open files'},looked=new Map,many=new Set([...files.keys()].map(f=>/^\/proc\/(\d+)\//.exec(f)?.[1]).filter(p=>p&&!own.has(+p))).size>1;
  const list=[];for(const[f,e]of files){const m=/^\/proc\/(\d+)(\/.*)?$/.exec(f),p=m&&!own.has(+m[1])?'/proc/OTHER'+(m[2]||'/'):f;if(f.startsWith(folder+'/'))continue;
   for(const s of FILES)if(s[4].test(p)&&(!s[5]||e.write)&&(s[0]!=='others'||many))add(s,p!==f?(k=>{(looked.get(k)||looked.set(k,new Set).get(k)).add(m[1]);return'\0'+k})(PART[(m[2]||'').split('/')[1]]||'other details'):f,e);list.push({path:f,write:e.write,times:e.times,first:e.first,ordinary:COMMON.test(p)})}
  for(const[c,e]of programs)for(const s of PROGRAMS)if(s[4].test(c))add(s,c,e);
  for(const[h,e]of asked)for(const s of ADDRESSES)if(s[4].test(h))add(s,'Looked up '+h,e);
  for(const u of log.urls)for(const s of ADDRESSES)if(s[4].test(u.host+u.path))add(s,`${u.method} ${u.host}${u.path}`,{times:u.times,first:null});
  // without the name of an address, its range can still show that it belongs to a company that keeps error records
  if(!signs.has('usage'))for(const a of addresses.values())if(network(a.to)==='Datadog')add(ADDRESSES.find(s=>s[0]==='usage'),`Connected to Datadog at ${a.to}`,a);
  const o=signs.get('others');if(o)o.examples=o.examples.map(x=>x[0]==='\0'?`Read ${x.slice(1)}, for ${looked.get(x.slice(1)).size} other programs`:x);
  if(refused)add(REFUSED,refused,{times:1,first:null});
  return{kind:'recording',id:t0,app:app.id,folder,seconds,planned:minutes*60,full,started:!running,note:busy,urlsKnown:log.worked,asked:[...asked].map(([name,e])=>({name,times:e.times,first:e.first})).sort((a,b)=>b.times-a.times),
   signs:[...signs.values()].sort((a,b)=>b.proves.length-a.proves.length),programs:[...programs].map(([command,e])=>({command,times:e.times,first:e.first})),
   files:list.sort((a,b)=>a.ordinary-b.ordinary||a.path.localeCompare(b.path)),addresses:[...addresses.values()].map(a=>({...a,place:local(a.to)?'here':home(a.to)?'home':'internet',logged:log.ips.has(a.to)})),
   urls:log.urls.sort((a,b)=>b.times-a.times),waiting:[...waiting.values()],flows:flows(nets).map(f=>({...f,place:local(f.to)?'here':home(f.to)?'home':'internet'})),measured:meter?'both':full?'sent':'',read:total.read,written:total.written,blocked:blocked.size,cut:files.size>=LIMIT}}}

// Puts names to numeric addresses by asking the computer's normal name service for the names the app is known to use.
export async function nameAddresses(rec,hosts=[]){const want=new Set(rec.addresses.filter(a=>a.place==='internet').map(a=>a.to)),names=[...new Set([...rec.asked.map(a=>a.name),...rec.urls.map(u=>u.host),...hosts])].filter(h=>/^[\w-]+(\.[\w-]+)+$/.test(h)&&!/^[\d.]+$/.test(h)).slice(0,400),found=new Map;
 const near=h=>(OWNERS[rec.app]?.test(h)||byHost(h)?0:1);names.sort((a,b)=>near(a)-near(b));let silent=0,heard=0;
 // names of the supplier and of known companies first, and only a few at a time
 if(want.size)await few(names,4,async h=>{if(!heard&&silent>=12)return;try{const l=await Promise.race([lookup(h,{all:true}),wait(6000).then(()=>{throw Object.assign(Error(),{code:'no answer in time'})})]);heard++;for(const x of l)if(want.has(x.address)){const s=found.get(x.address)||[];if(!s.includes(h))s.push(h);found.set(x.address,s)}}catch(e){if(e.code==='ENOTFOUND'&&heard)return;silent++;rec.unnamed||=String(e.code||e.message)}});if(heard)delete rec.unnamed;
 const mine=OWNERS[rec.app],own=new Set([...rec.asked.map(a=>a.name),...rec.urls.map(u=>u.host),...(rec.flows||[]).map(f=>f.name)]);
 // who really answers at each address that was used
 rec.leads=(await follow([...own].filter(h=>/^[\w-]+(\.[\w-]+)+$/.test(h)&&!/^[\d.]+$/.test(h)).slice(0,200))).leads;
 for(const[h,chain]of Object.entries(rec.leads)){const s=mine?.test(h)&&!KNOWN[h]?.leads&&chain.map(byHost).find(s=>s?.[4]==='watch');if(s&&!rec.signs.some(x=>x.id==='behind'&&x.examples.some(e=>e.startsWith(h))))rec.signs.push({id:'behind',title:`Contacted ${s[0]} through an address that carries the supplier’s name`,reason:`${s[0]} is another company. It ${s[1]}.`,proves:['cloaked','cloak'],times:1,first:rec.asked.find(a=>a.name===h)?.first??null,examples:[`${h} leads to ${chain.at(-1)}`]})}
 for(const f of rec.flows||[]){const same=(rec.flows||[]).filter(g=>g.to===f.to&&g.name).map(g=>g.name),all=[...new Set([...same,...(found.get(f.to)||[])])],sure=all.filter(h=>own.has(h));f.names=f.name?[f.name]:(sure.length?sure:all).slice(0,4);f.sure=!!f.name}
 for(const a of rec.addresses){const known=new Set([...rec.asked.map(x=>x.name),...rec.urls.map(u=>u.host)]),all=found.get(a.to)||[],sure=all.filter(h=>known.has(h));a.names=(sure.length?sure:all).slice(0,4);a.sure=sure.length>0;a.whose=a.port===53?'Name service, which finds addresses':a.place==='here'?'Inside this computer':a.place==='home'?'Own network':!a.names.length?'Unknown':sure.some(n=>KNOWN[n]?.leads)?KNOWN[sure.find(n=>KNOWN[n]?.leads)].service+', behind the supplier’s name':mine&&a.names.some(n=>mine.test(n))?'The supplier':'Another company'}
 return rec}
