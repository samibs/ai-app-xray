// Starts a published version on a computer that is thrown away afterwards, without signing in, and keeps what it did.
// The work is split, because a started program is not trusted: one computer starts it, another one judges the result.
import {existsSync} from 'node:fs';
import {mkdir,mkdtemp,readFile,readdir,rm,stat,writeFile} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {check} from './check.js';
import {findIn} from './find-apps.js';
import {APPS} from './knowledge/apps.js';
import {verdict} from './cache.js';
import {KNOWN,OWNERS} from './knowledge/outside.js';
import {T} from './knowledge/texts.js';
import {explain,spoken} from './knowledge/fields.js';
import {dated,tells} from './knowledge/starter.js';
import {clock,nameAddresses,record} from './record/index.js';
import {CHANNELS,download,open,order,versions} from './releases.js';
import {write} from './report/index.js';
import {slimRecording} from './publish.js';
import {VERSION} from './version.js';
import {code,list,load,many,overview} from './watch.js';

// goes up when recordings are made or judged in another way, so that the newest versions are recorded again
const RECORDER=9;
const linux=channels=>channels.filter(c=>c.kind==='apt'||c.starts),at=(home,c)=>path.join(home,'recordings',c.id);
// the newest version of each app that has not been started yet. A failed start is tried again only after an improvement of this program
export async function pending(home,channels=CHANNELS){const out=[];for(const c of linux(channels)){const v=(await load(path.join(home,'versions',c.id))).at(-1)?.pkg.version;if(!v)continue;const old=(await load(at(home,c))).find(x=>x.pkg.version===v);if(!old||old.recorder!==RECORDER||(old.failed&&old.by!==VERSION))out.push(c.id+'@'+v)}return out}

const LISTS=['asked','signs','programs','files','addresses','urls','waiting'];
export async function trial({wanted,out,minutes=3,channels=CHANNELS,dirs,say=console.log,options={}}){await mkdir(out,{recursive:true});
 for(const w of wanted){const[id,version]=w.split('@'),c=linux(channels).find(x=>x.id===id);if(!c||!/^\d+(?:\.\d+)+$/.test(version||''))throw Error(`“${w}” is not a version that can be started here.`);
  const tmp=await mkdtemp(path.join(os.tmpdir(),'xray-try-'));let x={kind:'recording',id:Date.now(),app:c.app,failed:''};say(`${c.name} ${version}`);
  try{const v=(await versions(c)).find(v=>v.version===version);if(!v)throw Error('This version is no longer offered.');
   const got=await download(c,v,tmp),root=await open(c,got.file,tmp),app=findIn(c.app,c.kind==='npm'?[root,path.join(root,'vendor/x86_64-unknown-linux-musl')]:['usr/lib/','opt/'].flatMap(d=>[c.pack,'Claude','ChatGPT'].map(n=>path.join(root,d+n))));if(app)app.terminal=c.kind==='npm';if(!app?.bin)throw Error('The program that starts the app was not found in its package.');
   say(`  Starting it for ${minutes} ${minutes===1?'minute':'minutes'}, without signing in.`);x=await record(app,{minutes,say:s=>say('  '+s),...options});
   // where this version keeps its cache and storage is read from the recording itself
   x.profile=[...new Set(x.files.filter(f=>f.write).map(f=>/^(\/.+?)\/(?:Partitions\/[^/]+\/)?(?:Cache|Network|Local Storage|LocalStorage|Session Storage)(?:\/|$|-)/.exec(f.path)?.[1]).filter(Boolean))].slice(0,20);
   say('  Reading what it downloaded.');const r=await check(app.path,{app:c.app,online:true,dirs:dirs||(x.profile.length?x.profile:undefined)});await nameAddresses(x,[...r.outside.map(o=>o.address),...r.hosts]);
   x.later=r.later;x.prints=r.prints;x.cache=r.cache;x.sha256=got.sha256;{const some=new Map;x.files=x.files.filter(f=>{if(f.ordinary)return false;const k=f.path.split('/').slice(0,6).join('/'),n=(some.get(k)||0)+1;some.set(k,n);return n<=150}).slice(0,3000)}
   // the temporary folder has a new name each time, so it is replaced by a fixed word
   x=JSON.parse(JSON.stringify(x).replaceAll(tmp,'/temporary'));say(`  Recorded for ${clock(x.seconds)}: ${x.urls.length} web addresses, ${x.signs.length} signs.`)}
  catch(e){x.failed=String(e.message).replaceAll(tmp,'/temporary').slice(0,400);say('  '+x.failed)}finally{await rm(tmp,{recursive:true,force:true})}
  x=slimRecording(x);Object.assign(x,{pkg:{name:c.name,version},version,channel:c.id,by:VERSION,recorder:RECORDER,folder:''});await writeFile(path.join(out,`${c.id}@${version}.json`),JSON.stringify(x)+'\n')}}

// the built-in browser of every such app talks to these on its own
const BROWSER=/(?:^|\.)(?:google|googleapis|gvt1|gvt2|gstatic|googleusercontent)\.com$/,NAME=/^(?=.{4,200}$)[\w-]+(?:\.[\w-]+)+$/;
export const hosts=x=>[...new Set([...(x.urls||[]).map(u=>u.host),...(x.asked||[]).map(a=>a.name)])].filter(h=>NAME.test(h)&&!/^[\d.]+$/.test(h)&&!/\.(?:internal|local|lan|home|arpa)$/.test(h)).map(h=>h.replace(/^(?:[0-9a-f]{8,}|r+\d+---sn-[\w-]+)\./,'*.')).filter((h,i,a)=>a.indexOf(h)===i).sort();
const programs=x=>[...new Set((x.programs||[]).map(p=>p.command.split(' ')[0].split('/').pop()))].sort(),signs=x=>(x.signs||[]).filter(s=>s.id!=='media');
const later=x=>(x.later?.found||[]).map(f=>({id:f.id,title:T[f.id]?.[0]||APPS.flatMap(a=>a.checks.map(c=>[a.id+':'+c[0],c[4]])).find(c=>c[0]===f.id)?.[1]||f.id,only:f.only}));
// an outside company behind the supplier’s own name counts as another company
const theirs=(x,h)=>!KNOWN[h]?.leads&&(OWNERS[x.app]?.test(h)||BROWSER.test(h)),named=h=>code(h)+(KNOWN[h]?.leads?', which leads to '+KNOWN[h].service:'');
const SERIOUS=new Set(APPS.flatMap(a=>a.checks.filter(c=>c[1]===3).map(c=>a.id+':'+c[0])));
export function startNews(x,earlier){const before=earlier.filter(y=>!y.failed&&order(y.pkg.version,x.pkg.version)<0),was=(f,k)=>new Set(before.flatMap(y=>f(y).map(k))),fresh=(f,k)=>{const s=was(f,k);return f(x).filter(v=>!s.has(k(v)))},self=v=>v,id=v=>v.id;
 const o={first:!before.length,signs:fresh(signs,id),hosts:fresh(hosts,self),programs:fresh(programs,self),later:fresh(later,id),level:'quiet'};if(x.failed)return{...o,level:'look'};
 if(o.later.some(f=>f.id==='known'||SERIOUS.has(f.id))||o.signs.some(s=>/^(?:outside|behind)$/.test(s.id)))o.level='alarm';else if(!o.first&&(o.signs.length||o.programs.length||o.later.some(f=>f.only)||o.hosts.some(h=>!theirs(x,h))))o.level='look';return o}

export function startLetter(c,x,n){const title=n.level==='alarm'?'look at this now':x.failed?'it did not start':n.first?'first recording':'something new',a=n.first?{signs:signs(x),hosts:hosts(x),programs:programs(x),later:later(x)}:n,word=n.first?'':', for the first time',other=a.hosts.filter(h=>!theirs(x,h)),mine=a.hosts.filter(h=>theirs(x,h));
 return[`# ${c.name} ${x.pkg.version} when started: ${title}`,'',x.failed?`It could not be recorded: ${code(x.failed)}`:`It ran for ${clock(x.seconds)} on a fresh computer. Nobody signed in and nobody touched it.${x.full?'':' Only the quick view was possible, so short actions can be missing.'}${x.note?' '+x.note:''}`,
  list('What it did'+word,a.signs,s=>`${s.title}${s.examples?.length?': '+code(s.examples[0]):''}. ${s.reason}`),list('Addresses of other companies'+word,other,named),list('Addresses of the supplier and of Google’s browser services'+word,mine,code,40),list('Other programs it started'+word,a.programs,code),
  list('Found in the code it downloaded after starting'+word,a.later,f=>f.title+(f.only?'. This is not in the installed files':'')),
  x.failed?'':x.later?.looked?`\n${many(x.later.read,'downloaded script was','downloaded scripts were')} examined${x.later.unread?`, and ${x.later.unread} could not be read`:''}.`:'\nIts cache was not found, so downloaded code could not be examined.',x.failed||!x.cache?.looked?'':'Tracking and fraud-check companies: '+verdict(x.cache),...(x.failed?[]:(x.cache?.services||[]).filter(s=>s.names?.length>5).map(s=>`\n**Names of the fields sent to ${s.service}** (the values are not kept)\n\n${(e=>e.groups.map(g=>`- ${g.title}: ${spoken(g)}`).join('\n')+(e.unknown.length?`\n- ${s.means&&Object.keys(s.means).length?'Not explained by its script':'Not explained, because its script was not in the cache'}: ${e.unknown.map(code).join(', ')}`:''))(explain(s.names,s.means))}\n`)),
  ...(x.cache?.services||[]).flatMap(s=>s.starts||[]).map(y=>`\n**How the supplier starts it**\n\nScript ${code(y.path.split('/').pop())}. ${y.n?dated(y)+' ':''}${tells(y).join(' ')}\n`),...(x.prints||[]).map(p=>`${p.name}: ${p.text}`),
  '','This shows only the first minutes before signing in. A function that waits for an account, for a date or for a signal from the supplier stays invisible here.',`Recorded ${new Date(x.id).toISOString().slice(0,16).replace('T',' ')} UTC with AI App X-ray ${x.by}.`].join('\n').replace(/\n{3,}/g,'\n\n')+'\n'}

// Takes the results of the other computer. It ran a program that is not trusted, so only what was expected is accepted.
export async function accept({home,from,channels=CHANNELS,makePdf=true,say=console.log}){const want=await pending(home,channels),done=[];let names=[];try{names=await readdir(from)}catch{}
 for(const f of names.filter(f=>f.endsWith('.json'))){const key=f.slice(0,-5),[id,version]=key.split('@'),c=channels.find(c=>c.id===id);if(!want.includes(key)||!c){say(`  ${f}: not expected, so it was ignored.`);continue}
  let x;try{if((await stat(path.join(from,f))).size>3e7)throw 0;x=JSON.parse(await readFile(path.join(from,f),'utf8'));if(x.kind!=='recording'||x.app!==c.app||x.pkg?.version!==version||x.pkg.name!==c.name||!Number.isFinite(x.id)||(!x.failed&&LISTS.some(k=>!Array.isArray(x[k]))))throw 0}catch{say(`  ${f}: not a valid recording, so it was ignored.`);continue}
  const known=(await load(at(home,c))).filter(y=>y.pkg.version!==version),n=startNews(x,known);await mkdir(at(home,c),{recursive:true});await writeFile(path.join(at(home,c),version+'.json'),JSON.stringify(x)+'\n');
  if(!x.failed){const all=await load(path.join(home,'versions',c.id)),r=all.find(y=>y.pkg.version===version);await write(path.join(home,'reports',c.id),{...r,later:x.later,prints:x.prints,cache:x.cache},all.filter(y=>order(y.pkg.version,version)<0).at(-1)||null,{makePdf,rec:x})}
  if(n.first||n.level!=='quiet'){await mkdir(path.join(home,'letters'),{recursive:true});await writeFile(path.join(home,'letters',`start-${c.id}-${version}.md`),startLetter(c,x,n))}
  done.push({channel:c.id,version,level:x.failed?'failed':n.level});say(`  ${c.name} ${version}: ${x.failed?'did not start':`${hosts(x).length} addresses, ${signs(x).length} signs`}.`)}
 if(done.length)await overview(home,channels);return done}
export const startTable=recs=>['','When it was started without signing in:','','| Version | Recorded | Addresses | Other companies | What it did |','|---|---|---:|---|---|',...[...recs].reverse().map(x=>`| ${x.pkg.version} | ${new Date(x.id).toISOString().slice(0,10)} | ${x.failed?'':hosts(x).length} | ${x.failed?'':hosts(x).filter(h=>!theirs(x,h)).slice(0,8).map(named).join(', ')||'None'} | ${x.failed?'Did not start: '+code(x.failed):signs(x).map(s=>s.title).join('. ')||'Nothing on the watch list'} |`)].join('\n');
