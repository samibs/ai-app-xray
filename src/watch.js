// Follows the published versions of the apps. Each new one is downloaded to a temporary folder, examined and removed.
// Nothing is started here. That is done by trial.js, on another computer.
import {mkdir,mkdtemp,readFile,readdir,rm,writeFile} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {check} from './check.js';
import {news} from './memory.js';
import {CHANNELS,download,open,order,secondOpinion,versions} from './releases.js';
import {write} from './report/index.js';
import {headline,ST} from './rules.js';
import {slim} from './publish.js';
import {startTable} from './trial.js';
import {VERSION} from './version.js';

const LEVEL={alarm:'Look at this now',look:'New and not explained',quiet:'Nothing new that matters',first:'First version seen'};
// text taken from an app is shown as code, so that it cannot act as a link, a mention or a heading
export const code=s=>'`'+String(s).replace(/[`\r\n|]+/g,' ').slice(0,160)+'`';
export const many=(n,a,b)=>`${n.toLocaleString('en-GB')} ${n===1?a:b}`;
export const list=(title,a,f,max=25)=>a.length?`\n**${title}**\n\n${a.slice(0,max).map(x=>'- '+f(x)).join('\n')}${a.length>max?`\n- and ${a.length-max} more, in the workbook of the report`:''}\n`:'';
export function letter(c,r,n){const x=r.release,both=k=>[...(n.fresh[k]||[]).map(y=>({...y,how:'never seen before'})),...(n.back[k]||[]).map(y=>({...y,how:`back, last seen in version ${y.last}`}))],named=both('switches').filter(y=>!/^\d+$/.test(y.n));
 return[`# ${c.name} ${r.pkg.version}: ${LEVEL[n.first?'first':n.level].toLowerCase()}`,'',`${headline(r)}. ${n.first?'This is the first version in the record, so there is nothing to compare it with yet.':`Compared with version ${n.since}, and with ${many(n.known,'earlier version','earlier versions')} in the record.`}`,
  x.changed?'\n**The supplier replaced this version without giving it a new number.** The file differs from the one examined before.':'',x.second==='different'?'\n**This file is not the one that Homebrew received for the same version.** It may have been replaced, or different people may get different files.':'',
  list('Judged worse than before',n.worse,y=>`${y.title}. Now: ${ST[y.at][0].toLowerCase()}.${y.was?` Before: ${ST[y.was][0].toLowerCase()}.`:''}`),
  list('Outside companies',both('companies'),y=>`${code(y.title)}, ${y.how}`),
  list('Parts with a cover name',both('covers'),y=>`${code(y.n)}, ${y.how}${y.at==='check'?'. It works like a hidden check':''}`),
  list('Unusual words',both('words'),y=>`${code(y.n)}, ${y.how}`,12),
  list('Named parts that can reach the computer',both('parts'),y=>`${code(y.n)}, ${y.how}`,15),
  named.length||both('switches').length?`\n**Remote switches**\n\n${many(both('switches').length,'switch is','switches are')} new or back, ${named.length} of them with a readable name.${named.length?' '+named.slice(0,12).map(y=>code(y.n)).join(', ')+'.':''}\n`:'',
  list('No longer there',[...(n.gone.signs||[]).map(y=>({n:y.title})),...(n.gone.companies||[]).map(y=>({n:y.title})),...(n.gone.covers||[])],y=>code(y.n)),
  '',`Something new is a reason to look, not proof of bad intent. ${x.proof==='signed'?'The file is the one the supplier signed.':x.proof==='npm'?'The file is the one that npm signed for the supplier’s account.':`The file came from the supplier’s official address${x.second==='same'?', and Homebrew received the same one':'. There is no signature that this program can check'}.`} For this result it was unpacked and read, not started.`,'',`File: ${x.url}`,`SHA-256: \`${x.sha256}\``,`Examined ${new Date(r.id).toISOString().slice(0,16).replace('T',' ')} UTC with AI App X-ray ${r.by}.`].join('\n').replace(/\n{3,}/g,'\n\n')+'\n'}

export async function load(dir){let n=[];try{n=await readdir(dir)}catch{}const out=[];for(const f of n.filter(f=>/^\d[\d.]*\.json$/.test(f)))out.push(JSON.parse(await readFile(path.join(dir,f),'utf8')));return out.sort((a,b)=>order(a.pkg.version,b.pkg.version))}
const table=all=>['# Versions examined','','Made by the watcher after every run. Newest first. “New” counts what no earlier version in this record had.','','A program makes these results. Nobody has checked them, unless an issue about the version carries the label “confirmed”.','',...all.map(([c,rs,recs])=>[`## ${c.name}`,'','| Version | Examined | Result | Compared with the version before | New parts | New switches |','|---|---|---|---|---:|---:|',...[...rs].reverse().map(r=>{const n=news(r,rs);return`| ${r.pkg.version} | ${new Date(r.id).toISOString().slice(0,10)} | ${headline(r)} | ${LEVEL[n.first?'first':n.level]} | ${n.first?'':n.fresh.parts.length} | ${n.first?'':n.fresh.switches.length} |`}),...(recs.length?[startTable(recs)]:[]),''].join('\n'))].join('\n')+'\n';
export async function overview(home,channels){const all=[];for(const c of channels){const k=await load(path.join(home,'versions',c.id));if(k.length)all.push([c,k,await load(path.join(home,'recordings',c.id))])}if(all.length)await writeFile(path.join(home,'README.md'),table(all))}

// home/versions holds one file per version, home/letters what to tell about the new ones, home/reports the full reports
export async function watch({home,back=3,only,channels=CHANNELS,online=true,makePdf=true,say=console.log,progress}){
 const picked=channels.filter(c=>!only||c.id===only||c.app===only);if(!picked.length)throw Error('Choose one of: claude, chatgpt, claudecode, codex, '+channels.map(c=>c.id).join(', '));
 const done=[],problems=[];await rm(path.join(home,'letters'),{recursive:true,force:true});
 for(const c of picked){const dir=path.join(home,'versions',c.id);let known=await load(dir),offered;
  try{offered=await versions(c)}catch(e){problems.push(e.message);say('  '+e.message);continue}
  const newest=known.at(-1)?.pkg.version,at=v=>known.find(r=>r.pkg.version===v.version);
  let todo=known.length?offered.filter(v=>order(v.version,newest)>0||(at(v)&&v.sha256&&at(v).release.sha256!==v.sha256)):offered.slice(-back);
  // after an improvement of this program, the last version is read again, so that both sides are judged alike
  const last=offered.find(v=>v.version===newest);if(last&&at(last).by!==VERSION&&!todo.includes(last))todo=[last,...todo];
  say(`${c.name}: ${offered.at(-1).version} is the newest. ${todo.length?`${many(todo.length,'version','versions')} to examine.`:'Already examined.'}`);
  const start=!known.length;for(const v of todo){const tmp=await mkdtemp(path.join(os.tmpdir(),'xray-new-'));
   try{const old=at(v),got=await download(c,v,tmp);let r=await check(await open(c,got.file,tmp),{app:c.app,traces:false,online,progress});
    if(r.app!==c.app)throw Error(`The file of ${c.name} ${v.version} was not recognised as this app, so it was not recorded.`);
    // the version in the file name leads, because a program can carry a shorter number inside
    r.pkg={...r.pkg,name:r.pkg?.name||c.name,version:v.version};r.source=c.name;r.folder='';r.release={url:v.url,sha256:got.sha256,size:got.size,proof:v.proof,second:await secondOpinion(c,v,got.sha256),changed:!!old&&old.release.sha256!==got.sha256};
    r=slim(r);const again=!!old&&!r.release.changed,n=news(r,known);if(r.release.changed||r.release.second==='different')n.level='alarm';
    known=[...known.filter(x=>x!==old),r].sort((a,b)=>order(a.pkg.version,b.pkg.version));await mkdir(dir,{recursive:true});await writeFile(path.join(dir,v.version+'.json'),JSON.stringify(r)+'\n');
    const earlier=known.filter(x=>order(x.pkg.version,v.version)<0).at(-1)||null;let report='';if(!again)report=(await write(path.join(home,'reports',c.id),r,earlier,{makePdf})).folder;
    if(!again&&(start?v===todo.at(-1):n.level!=='quiet')){await mkdir(path.join(home,'letters'),{recursive:true});await writeFile(path.join(home,'letters',`${start?'first':n.level}-${c.id}-${v.version}.md`),letter(c,r,n))}
    done.push({channel:c.id,version:v.version,level:again?'again':n.first?'first':n.level,report});say(`  ${v.version}: ${headline(r)}. ${again?'Read again with the improved program.':LEVEL[n.first?'first':n.level]+'.'}`)}
   catch(e){problems.push(`${c.name} ${v.version}: ${e.message}`);say(`  ${v.version}: ${e.message}`)}finally{await rm(tmp,{recursive:true,force:true})}}}
 await overview(home,channels);
 return{done,problems}}
