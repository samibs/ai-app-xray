#!/usr/bin/env node
// AI app X-ray: checks installed AI apps for hidden features and backdoors, and writes a report.
import {existsSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseArgs} from 'node:util';

if(+process.versions.node.split('.')[0]<20){console.error('This program needs Node.js 20 or newer. You have '+process.versions.node+'.');process.exit(1)}
const warn=process.emitWarning;process.emitWarning=(w,...a)=>/openAsBlob|Blob/i.test(String(w))?undefined:warn.call(process,w,...a);
const {check}=await import('./src/check.js'),{findApps}=await import('./src/find-apps.js'),store=await import('./src/store.js'),{write}=await import('./src/report/index.js'),{headline,label,when}=await import('./src/rules.js');

const HERE=path.dirname(fileURLToPath(import.meta.url)),HELP=`AI app X-ray

  node xray.js                    Check Claude and ChatGPT where they are installed, and write a report
  node xray.js check FOLDER       Check another app, folder or downloaded file
  node xray.js list               Show the earlier checks, newest first
  node xray.js compare OLD NEW    Write a report on what changed between two checks (numbers from the list)
  node xray.js help               Show this text

  --no-pdf       Do not make the PDF
  --out FOLDER   Keep checks and reports in this folder instead of beside the program`;

let args;try{args=parseArgs({allowPositionals:true,options:{'no-pdf':{type:'boolean'},out:{type:'string'},help:{type:'boolean',short:'h'}}})}catch(e){console.error(e.message.split('. ')[0]+'.\n\n'+HELP);process.exit(1)}
const [cmd='all',...rest]=args.positionals,base=args.values.out?path.resolve(args.values.out):HERE,CHECKS=path.join(base,'checks'),REPORTS=path.join(base,'reports'),makePdf=!args.values['no-pdf'];

const live=process.stdout.isTTY;let last=0;
const progress=p=>{if(!live||Date.now()-last<150)return;last=Date.now();const w=(process.stdout.columns||80)-1;process.stdout.write('\r'+`  ${Math.min(99,Math.round(p.part*100))}%, ${p.files.toLocaleString()} files. ${p.path.split('/').pop()}`.slice(0,w).padEnd(w))};
const clear=()=>{if(live)process.stdout.write('\r'+' '.repeat((process.stdout.columns||80)-1)+'\r')};

async function one(target,app){
 console.log(`\nReading ${target}`);
 const r=await check(target,{app,progress});clear();
 const before=store.previous(await store.list(CHECKS),r);await store.save(CHECKS,r);
 tell(await write(REPORTS,r,before,{makePdf}))}

function tell({folder,data:d,pdf}){const bad=d.rules.filter(x=>x.state==='bad'),c=d.change,t=d.r.traces;
 console.log(`\n${d.name}\n  ${d.headline}`);for(const x of bad)console.log(`  - ${x.name}: ${x.why}`);
 if(t)console.log(`  Umber Finch: ${t.verdict}`);
 if(c)console.log(`  Since ${c.from.label}: ${c.signs.added.length} new and ${c.signs.gone.length} gone signs, ${c.switches.added.length} new and ${c.switches.gone.length} gone switches`);
 if(d.r.closed.length)console.log(`  ${d.r.closed.length} ${d.r.closed.length===1?'part':'parts'} could not be opened`);
 console.log(`  Report: ${path.join(folder,pdf?.ok?'report.pdf':'report.html')}\n  Every detail: ${path.join(folder,'details.xlsx')}`);if(pdf&&!pdf.ok)console.log('  No PDF. '+pdf.why)}

try{
 if(args.values.help||cmd==='help')console.log(HELP);
 else if(cmd==='all'){const apps=findApps();if(!apps.length)throw Error('Claude and ChatGPT were not found in their usual places. Name the folder: node xray.js check FOLDER');
  let failed=0;for(const a of apps)try{await one(a.path,a.id)}catch(e){clear();failed++;console.error(`  ${a.path} could not be checked. ${e.message}`)}if(failed)process.exitCode=1}
 else if(cmd==='check'){if(!rest[0])throw Error('Name the folder or file to check: node xray.js check FOLDER');if(!existsSync(rest[0]))throw Error(`“${rest[0]}” does not exist.`);await one(rest[0])}
 else if(cmd==='list'){const l=await store.list(CHECKS);console.log(l.length?l.map((r,i)=>`${String(i+1).padStart(3)}  ${when(r.id)}  ${label(r)}  ${headline(r)}`).join('\n'):'No checks yet. Run: node xray.js')}
 else if(cmd==='compare'){const l=await store.list(CHECKS),[a,b]=rest.map(x=>l[+x-1]);if(!a||!b||a===b)throw Error('Give two different numbers from the list, the older one first: node xray.js compare 2 1');const[o,n]=a.id<b.id?[a,b]:[b,a];if(o.app!==n.app)console.log('These are two different apps, so nearly everything will differ.');tell(await write(REPORTS,n,o,{makePdf}))}
 else throw Error(`“${cmd}” is not a command.\n\n${HELP}`)
}catch(e){clear();console.error(e.message);process.exitCode=1}
