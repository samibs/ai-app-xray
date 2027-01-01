#!/usr/bin/env node
// AI app X-ray: checks installed AI apps for hidden features and backdoors, and writes a report.
import {existsSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseArgs} from 'node:util';

if(+process.versions.node.split('.')[0]<20){console.error('This program needs Node.js 20 or newer. You have '+process.versions.node+'.');process.exit(1)}
const warn=process.emitWarning;process.emitWarning=(w,...a)=>/openAsBlob|Blob|SQLite/i.test(String(w))?undefined:warn.call(process,w,...a);
const {check}=await import('./src/check.js'),{findApps}=await import('./src/find-apps.js'),store=await import('./src/store.js'),{write}=await import('./src/report/index.js'),{appOf,headline,label,when}=await import('./src/rules.js'),{amount}=await import('./src/report/traffic.js'),{clock}=await import('./src/record/index.js'),{verdict:cached}=await import('./src/cache.js');

const HERE=path.dirname(fileURLToPath(import.meta.url)),HELP=`AI app X-ray

  node xray.js                    Check Claude, ChatGPT, Claude Code and Codex where they are installed, and write a report
  node xray.js check FOLDER       Check another app, folder or downloaded file
  node xray.js record APP         Watch claude, chatgpt, claudecode or codex while you leave it alone (Linux)
  node xray.js report NUMBER      Write the report of an earlier check again (number from the list)
  node xray.js list               Show the earlier checks, newest first
  node xray.js compare OLD NEW    Write a report on what changed between two checks (numbers from the list)
  node xray.js watch              Look for new published versions, download and examine them, and remember what was seen
  node xray.js try                Start the newest versions and record them. Only for a computer that is thrown away
  node xray.js help               Show this text

  --minutes N    How long to record. 10 unless you say otherwise
  --only APP     With watch: only claude, chatgpt, claudecode or codex
  --back N       With watch, the first time: how many earlier versions to learn from. 3 unless you say otherwise
  --public       Also make a short edition that is safe to publish
  --offline      Do not ask the internet name service who answers at the app’s addresses
  --no-pdf       Do not make the PDF
  --prepared-by NAME, --prepared-for NAME, --classification WORD
                 Shown on the cover. The classification is Internal unless you change it
  --logo FILE    Put another logo on the cover (SVG, PNG, JPG or WebP)
  --out FOLDER   Keep checks and reports in this folder instead of beside the program`;

let args;try{args=parseArgs({allowPositionals:true,options:{offline:{type:'boolean'},'no-pdf':{type:'boolean'},out:{type:'string'},minutes:{type:'string'},only:{type:'string'},disposable:{type:'boolean'},pending:{type:'boolean'},accept:{type:'string'},back:{type:'string'},public:{type:'boolean'},'prepared-by':{type:'string'},'prepared-for':{type:'string'},classification:{type:'string'},logo:{type:'string'},help:{type:'boolean',short:'h'}}})}catch(e){console.error(e.message.split('. ')[0]+'.\n\n'+HELP);process.exit(1)}
const [cmd='all',...rest]=args.positionals,base=args.values.out?path.resolve(args.values.out):HERE,CHECKS=path.join(base,'checks'),REPORTS=path.join(base,'reports'),RECORDINGS=path.join(base,'recordings'),makePdf=!args.values['no-pdf'],about={preparedBy:args.values['prepared-by'],preparedFor:args.values['prepared-for'],classification:args.values.classification,publish:args.values.public,logo:args.values.logo};

const live=process.stdout.isTTY;let last=0;
const progress=p=>{if(!live||Date.now()-last<150)return;last=Date.now();const w=(process.stdout.columns||80)-1;process.stdout.write('\r'+`  ${Math.min(99,Math.round(p.part*100))}%, ${p.files.toLocaleString()} files. ${p.path.split('/').pop()}`.slice(0,w).padEnd(w))};
const clear=()=>{if(live)process.stdout.write('\r'+' '.repeat((process.stdout.columns||80)-1)+'\r')};

async function one(target,app){
 console.log(`\nReading ${target}`);
 const r=await check(target,{app,progress,online:!args.values.offline});clear();
 const before=store.previous(await store.list(CHECKS),r);await store.save(CHECKS,r);
 tell(await write(REPORTS,r,before,{makePdf,about,rec:await store.recording(RECORDINGS,r)}))}

async function watch(name){const minutes=Number(args.values.minutes??10);if(!(minutes>=.2&&minutes<=720))throw Error('Give --minutes a number between 0.2 and 720.');
 const app=findApps().find(a=>a.id===name);if(!app)throw Error(['claude','chatgpt','claudecode','codex'].includes(name)?`${name} was not found in its usual place.`:'Name the app to record: node xray.js record claude, chatgpt, claudecode or codex');if(!app.bin)throw Error(`The program that starts ${name} was not found in ${app.path}.`);
 const {record,nameAddresses}=await import('./src/record/index.js'),stop=new AbortController,early=()=>{if(stop.signal.aborted)process.exit(1);stop.abort();clear();console.log('Stopping early and writing the report.')};process.on('SIGINT',early);process.on('SIGTERM',early);
 console.log(`Recording ${name} for ${minutes} ${minutes===1?'minute':'minutes'}. Leave the app alone: what it does by itself is what counts.\nIf the app is not open, it is started now and closed at the end. Press Ctrl+C to stop early.`);
 const x=await record(app,{minutes,stop:stop.signal,say:s=>{clear();console.log(s)},progress:p=>{if(!live)return;const w=(process.stdout.columns||80)-1;process.stdout.write('\r'+`  ${Math.floor(p.left/60)}:${String(p.left%60).padStart(2,'0')} left. ${p.files.toLocaleString()} files, ${p.addresses} addresses.`.slice(0,w).padEnd(w))}});clear();
 process.off('SIGINT',early);process.off('SIGTERM',early);if(!x.started)console.log('The app was already open. For its first moments and exact web addresses, close it and record again.');else if(!x.full)console.log('For the full view with every file, install strace and record again.');
 console.log(`\nNow reading ${app.path}`);const r=await check(app.path,{app:name,progress,online:!args.values.offline});clear();x.version=r.pkg?.version||'';x.folder=r.folder;await nameAddresses(x,[...r.outside.map(o=>o.address),...r.hosts]);await store.saveRecording(RECORDINGS,x);
 const before=store.previous(await store.list(CHECKS),r);await store.save(CHECKS,r);tell(await write(REPORTS,r,before,{makePdf,about,rec:x}))}

function tell({folder,data:d,pdf}){const bad=d.rules.filter(x=>x.state==='bad'),c=d.change,t=d.r.traces;
 console.log(`\n${d.name}\n  ${d.grade}. ${d.verdict}`);for(const x of bad)console.log(`  - ${x.name}: ${x.why}`);
 if(d.rec){console.log(`  Recorded for ${clock(d.rec.seconds)} on ${when(d.rec.id)}:`);for(const s of d.rec.signs)console.log(`  - ${s.title}`);if(!d.rec.signs.length)console.log('  - None of the actions this program watches for were seen');
  const f=d.rec.flow;if(f?.companies.length)for(const c of f.companies.slice(0,8))console.log(`  - ${c.who==='The supplier'?appOf(d.r).maker||c.who:c.who} received ${amount(c.sent)}${c.kind==='watch'?'. It '+c.does:''}${f.rows.some(r=>r.who===c.who&&/address range/.test(r.note))?' (known from its address range)':''}`);
  if(!d.full)console.log('  Limit: the quick view was used, or the app was already open. Its first moments and very short actions are missing, so this does not show that nothing else happened.');
  if(d.rec.unnamed)console.log(`  The name service of this computer gave no answer (${d.rec.unnamed}), so addresses have no names. To test it: getent hosts claude.ai`)}
 if(d.r.cache)console.log(`  Outside companies, from the app’s cache: ${cached(d.r.cache)}`);
 const l=d.r.later;if(l?.looked)console.log(`  Code downloaded later: ${l.read} scripts from the cache examined${l.unread?`, ${l.unread} could not be read (${l.why})`:''}. ${l.found.length?'Seen there: '+l.found.map(f=>d.titleOf(f.id)).join(', '):'No sign of a hidden check'}.`);else if(l)console.log('  Code downloaded later: the app’s cache was not found, so this could not be examined.');
 for(const x of d.r.prints||[])console.log(`  ${x.name}: ${[x.text,x.detail].filter(Boolean).join(' ')}`);
 if(t)console.log(`  Umber Finch: ${t.verdict}`);
 if(c)console.log(`  Since ${c.from.label}: ${c.signs.added.length} new and ${c.signs.gone.length} gone signs, ${c.switches.added.length} new and ${c.switches.gone.length} gone switches`);
 if(d.r.closed.length)console.log(`  ${d.r.closed.length} ${d.r.closed.length===1?'part':'parts'} could not be opened`);
 console.log(`  Report: ${path.join(folder,pdf?.ok?'report.pdf':'report.html')}\n  Every detail: ${path.join(folder,'details.xlsx')}`);if(about.publish)console.log(`  To publish: ${path.join(folder,pdf?.ok?'report-public.pdf':'report-public.html')}`);if(pdf&&!pdf.ok)console.log('  No PDF. '+pdf.why)}

try{
 if(args.values.help||cmd==='help')console.log(HELP);
 else if(cmd==='all'){const apps=findApps();if(!apps.length)throw Error('Claude, ChatGPT, Claude Code and Codex were not found in their usual places. Name the folder: node xray.js check FOLDER');
  let failed=0;for(const a of apps)try{await one(a.path,a.id)}catch(e){clear();failed++;console.error(`  ${a.path} could not be checked. ${e.message}`)}if(failed)process.exitCode=1}
 else if(cmd==='check'){if(!rest[0])throw Error('Name the folder or file to check: node xray.js check FOLDER');if(!existsSync(rest[0]))throw Error(`“${rest[0]}” does not exist.`);await one(rest[0])}
 else if(cmd==='record')await watch(rest[0]);
 else if(cmd==='watch'){const back=Number(args.values.back??3);if(!(Number.isInteger(back)&&back>0&&back<=30))throw Error('Give --back a whole number between 1 and 30.');const{watch:follow}=await import('./src/watch.js'),x=await follow({home:path.join(base,'history'),back,only:args.values.only,online:!args.values.offline,makePdf,progress});clear();console.log(x.done.length?`\n${x.done.length} examined. The list is in ${path.join(base,'history','README.md')}`:x.problems.length?'\nNothing was examined.':'\nNo new version.');if(x.problems.length){console.error('Problems:\n'+x.problems.map(p=>'  '+p).join('\n'));process.exitCode=1}}
 else if(cmd==='try'){const{pending,trial,accept}=await import('./src/trial.js'),home=path.join(base,'history');
  if(args.values.pending)console.log((await pending(home)).join(' '));
  else if(args.values.accept){const d=await accept({home,from:path.resolve(args.values.accept),makePdf});console.log(d.length?`${d.length} recorded.`:'Nothing was recorded.')}
  else{if(!args.values.disposable)throw Error('This starts a downloaded app and reads what it stores on this computer, so it is meant for a computer that is thrown away afterwards. To record the app you use yourself: node xray.js record claude. If this computer is disposable, add --disposable.');
   const minutes=Number(args.values.minutes??3);if(!(minutes>=.05&&minutes<=60))throw Error('Give --minutes a number between 0.05 and 60.');await trial({wanted:rest.length?rest:await pending(home),out:path.join(base,'tried'),minutes})}}
 else if(cmd==='list'){const l=await store.list(CHECKS);console.log(l.length?l.map((r,i)=>`${String(i+1).padStart(3)}  ${when(r.id)}  ${label(r)}  ${headline(r)}`).join('\n'):'No checks yet. Run: node xray.js')}
 else if(cmd==='report'){const l=await store.list(CHECKS),r=l[+(rest[0]??1)-1];if(!r)throw Error('Give a number from the list: node xray.js report 1');if(!r.says)console.log('This check was made by an older version, which did not read the application’s own screen texts. Run node xray.js for a complete result.');tell(await write(REPORTS,r,store.previous(l,r),{makePdf,about,rec:await store.recording(RECORDINGS,r)}))}
 else if(cmd==='compare'){const l=await store.list(CHECKS),[a,b]=rest.map(x=>l[+x-1]);if(!a||!b||a===b)throw Error('Give two different numbers from the list, the older one first: node xray.js compare 2 1');const[o,n]=a.id<b.id?[a,b]:[b,a];if(o.app!==n.app)console.log('These are two different apps, so nearly everything will differ.');tell(await write(REPORTS,n,o,{makePdf,about,rec:await store.recording(RECORDINGS,n)}))}
 else throw Error(`“${cmd}” is not a command.\n\n${HELP}`)
}catch(e){clear();console.error(e.message);process.exitCode=1}
