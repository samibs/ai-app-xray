// The readable report. The same page is printed to PDF.
import {clock} from '../record/index.js';
import {level,size,swClue,when} from './content.js';

const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const n=x=>Number(x).toLocaleString('en-GB'),many=(k,a,b)=>`${n(k)} ${k===1?a:b}`;
const link=(u,t)=>/^https:\/\//.test(u)?`<a href="${esc(u)}">${esc(t)}</a>`:esc(t);
const ul=(a,none)=>a.length?`<ul>${a.map(x=>`<li>${x}</li>`).join('')}</ul>`:`<p class="soft">${none}</p>`;
const table=(head,rows,widths=[])=>`<table><thead><tr>${head.map((h,i)=>`<th${widths[i]?` style="width:${widths[i]}"`:''}>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
const tag=(l,t)=>`<span class="tag t${l}">${esc(t)}</span>`;
const sw=x=>`<b>${esc(x[1]||'Number '+x[0])}</b>${swClue(x)?'. '+esc(swClue(x)):''}`;
const some=(a,k,f,where)=>a.slice(0,k).map(f).concat(a.length>k?[`${n(a.length-k)} more, in the workbook on the sheet “${where}”`]:[]);

const CSS=`:root{--ink:#17181a;--soft:#565a61;--line:#d5d7db;--fill:#f3f4f5;--bad:#a81e12;--ask:#7a5200}
*{box-sizing:border-box}html{font:15px/1.5 "Inter","Segoe UI",system-ui,"Noto Sans",Arial,sans-serif;color:var(--ink);background:#fff}body{margin:0;padding:32px 40px}
h1{font-size:30px;line-height:1.2;margin:0 0 4px}h2{font-size:21px;margin:36px 0 8px;padding-top:14px;border-top:2px solid var(--ink)}h3{font-size:16px;margin:18px 0 4px}p{margin:6px 0;max-width:100ch}
.result{font-size:21px;font-weight:650;margin:14px 0 4px}.soft{color:var(--soft)}.facts{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:10px 28px;margin:18px 0 0;padding:0}.facts dt{color:var(--soft);font-size:13px}.facts dd{margin:0;overflow-wrap:anywhere}
table{border-collapse:collapse;width:100%;margin:10px 0;table-layout:fixed}th,td{text-align:left;vertical-align:top;padding:7px 12px 7px 0;border-bottom:1px solid var(--line);overflow-wrap:anywhere}th{font-size:13px;color:var(--soft)}tr{break-inside:avoid}thead{display:table-header-group}
ul{margin:6px 0;padding-left:20px}li{margin:3px 0;overflow-wrap:anywhere}.tag{font-weight:650}.t3{color:var(--bad)}.t2{color:var(--ask)}article{margin:18px 0}article h3{margin-top:0;break-after:avoid}
.ev{background:var(--fill);padding:8px 12px;margin:6px 0;break-inside:avoid;font-size:13px}code{font:12px/1.45 "JetBrains Mono","Cascadia Mono",Consolas,"DejaVu Sans Mono",monospace;overflow-wrap:anywhere;display:block}.ev b{overflow-wrap:anywhere}
.two{display:grid;grid-template-columns:1fr 1fr;gap:0 36px}h2,h3{break-after:avoid}a{color:inherit}
@media(max-width:700px){body{padding:20px 16px}.two{grid-template-columns:1fr}}
@media print{html{font-size:10.5pt}body{padding:0}@page{size:A4;margin:16mm 15mm 18mm}h1{font-size:21pt}h2{font-size:14.5pt;margin-top:20pt}.result{font-size:14.5pt}code{font-size:8.5pt}.ev,th,.facts dt{font-size:9.5pt}}`;

function recorded(x,d){if(!x)return`<h2>What did it do when left alone?</h2><p>Not recorded yet. The files can only show what the app is able to do. To see what it really does by itself, run <b>node xray.js record ${esc(d.r.app)}</b>.</p>`;
 const net=x.addresses.filter(a=>a.place!=='here'&&a.port!==53),reached=x.waiting.filter(w=>!/^127\.|^::1$/.test(w.from));
 const group=Object.values(net.reduce((o,a)=>{const k=a.names[0]||a.to,g=o[k]??={name:k,whose:a.whose,times:0,to:[]};g.times+=a.times;g.to.push(a.to);return o},{})).sort((a,b)=>b.times-a.times),odd=x.urlsKnown?net.filter(a=>!a.logged&&a.place==='internet'):[];
 return`<h2>What did it do when left alone?</h2><p>Recorded for ${clock(x.seconds)} on ${esc(when(x.id))}. ${x.started?'This program started the app and closed it afterwards, so its first moments are included.':'The app was already running, so what it did at its start is missing.'} ${x.full?'Full view: every file it opened and every program it started was noted.':'Quick view: the app was looked at several times a second, so very short actions can be missed.'}${x.note?' '+esc(x.note):''}</p>
<p class="soft">Anything you did in the app during this time is in here too. Messages are sent encrypted, so this shows where data went and not what was in it.</p>
${x.signs.length?table(['What it did','Example','Possible ordinary reason'],x.signs.map(s=>[`<b>${esc(s.title)}</b><br><span class="soft">${many(s.times,'time','times')}${s.first!=null?`, first after ${clock(s.first)}`:''}</span>`,s.examples.slice(0,3).map(e=>`<code>${esc(e)}</code>`).join(''),esc(s.reason)]),['34%','36%','30%']):'<p><b>None of the actions this program watches for were seen.</b></p>'}
<h3>Where it connected</h3>${group.length?table(['Address','Whose','Connections'],group.slice(0,30).map(g=>[esc(g.name)+(g.name!==g.to[0]?` <span class="soft">(${esc(g.to[0])}${g.to.length>1?` and ${g.to.length-1} more`:''})</span>`:''),esc(g.whose),n(g.times)]),['60%','24%','16%'])+(group.length>30?`<p>${n(group.length-30)} more, in the workbook on the sheet “Connections”.</p>`:''):'<p>No connections outside this computer were seen.</p>'}
<p class="soft">Names are matched from the address number, and several companies can share one number, so a name can be wrong.${x.asked.length?' Names it looked up are preferred.':''}${x.urlsKnown?' The exact web addresses below come from the app’s own network log.':''}</p>
${odd.length?`<p><b>${many(odd.length,'connection address is','connection addresses are')} missing from the app’s own network log</b>: ${odd.slice(0,8).map(a=>esc(a.names[0]||a.to)).join(', ')}. This is common for background parts and helper programs, but worth a look.</p>`:''}
${x.asked.length?`<h3>Names it looked up</h3><p class="soft">Before connecting, a program asks the computer to find an address by its name. These are exact.</p>${ul(some(x.asked,40,a=>`${esc(a.name)} <span class="soft">(${many(a.times,'time','times')}, first after ${clock(a.first)})</span>`,'Connections'),'')}`:''}
${x.urls.length?`<h3>Exact web addresses it asked for</h3>${ul(some(x.urls,20,u=>`${esc(u.method)} ${esc(u.host+u.path)}${u.times>1?` <span class="soft">(${n(u.times)} times)</span>`:''}`,'Connections'),'')}`:''}
<h3>Programs it started</h3>${ul(some(x.programs,20,p=>esc(p.command)+(p.times>1?` <span class="soft">(${n(p.times)} times)</span>`:''),'Programs started'),'None outside its own folder.')}
${reached.length?`<h3>Waiting for connections from other devices</h3>${ul(reached.map(w=>`Port ${esc(w.port)} on ${esc(w.from)}`),'')}`:''}
<p class="soft">It opened ${n(x.files.length)} different files outside its own folder${x.cut?', and more that were not kept':''}, listed in the workbook. Together its parts read ${size(x.read)} and wrote ${size(x.written)}, on disk, between its own parts and over the network.${x.blocked?` ${many(x.blocked,'part is','parts are')} shielded by the system, so ${x.full?'their open connections':'their files and connections'} could not be listed directly.`:''}</p>`}

function changes(c){if(!c)return`<p>This is the first check of this app kept on this computer, so there is nothing to compare with yet. The next check will show what changed.</p>`;
 const pair=(t,a,b,none='Nothing.')=>`<div class="two"><div><h3>New: ${t}</h3>${ul(a,none)}</div><div><h3>Gone: ${t}</h3>${ul(b,none)}</div></div>`;
 const e=esc,k=25;
 return`<p>Compared with <b>${e(c.from.label)}</b>, checked ${e(when(c.from.id))}.${c.sameVersion?' It is the same version.':''}</p>${c.sameScanner?'':'<p><b>Careful:</b> the earlier check used another version of this program, so some differences may come from the program and not from the app.</p>'}
 ${c.rules.length?table(['Rule','Before','Now'],c.rules.map(x=>[e(x.name),e(x.before),`<b>${e(x.now)}</b>`]),['56%','22%','22%']):'<p>The answers to the eleven rules are the same.</p>'}
 ${pair('signs',c.signs.added.map(e),c.signs.gone.map(e))}
 ${pair(`remote switches (${n(c.switches.added.length)} new, ${n(c.switches.gone.length)} gone)`,some(c.switches.added.filter(x=>x[1]||x[2]||x[3]),k,sw,'Changes'),some(c.switches.gone.filter(x=>x[1]||x[2]||x[3]),k,sw,'Changes'))}
 ${pair('programs and unusual files',some(c.files.added,k,x=>`${e(x[0])}, ${size(x[1])}${x[2]===3?' <b>(look closely)</b>':''}`,'Changes'),some(c.files.gone,k,x=>`${e(x[0])}, ${size(x[1])}${x[2]===3?' <b>(look closely)</b>':''}`,'Changes'))}
 ${pair('web addresses',some(c.hosts.added,k,e,'Changes'),some(c.hosts.gone,k,e,'Changes'))}
 ${c.cut?'<p class="soft">Only the 300 most frequent web addresses and the first 1,200 programs and unusual files are kept for each check, so a few differences in those two lists may be missing or may not be real.</p>':''}`}

export function html(d){const{r}=d,tr=r.traces;
 return`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(d.name)}: AI app X-ray report</title><style>${CSS}</style></head><body>
<h1>${esc(d.name)}</h1><p class="soft">AI app X-ray report, ${esc(d.date)}</p>
<p class="result">${esc(d.headline)}</p>${d.version?`<p>${esc(d.version)}</p>`:''}
<p>This shows what the installed app contains and could do. ${d.rec?'The recording also shows what it did when left alone.':'It does not show what the app did or sent.'} A result is a reason to look further, not proof of wrongdoing.</p>
<dl class="facts"><div><dt>Folder that was read</dt><dd>${esc(r.folder)}</dd></div><div><dt>Files read</dt><dd>${n(r.files)} (${esc(d.size)})</dd></div><div><dt>Parts that could not be opened</dt><dd>${n(r.closed.length)}</dd></div><div><dt>Time taken</dt><dd>${Math.max(1,Math.round(r.took/1000))} seconds</dd></div><div><dt>Version of this program</dt><dd>${esc(r.by)}</dd></div></dl>
<h2>Does it follow the rules?</h2><p class="soft">These eleven rules are this program’s own. “Looks broken” means a sign was found that ordinary apps do not have. “Able to, not proven” means the app has the means, and its files cannot show whether it misuses them. “Did this” means the recording caught it doing at least one of the things named, which can still have a good reason.</p>
${table(['Rule','Answer','Why'],d.rules.map(x=>[esc(x.name),tag({bad:3,did:3,ask:2}[x.state]||0,x.answer),esc(x.why)]),['34%','16%','50%'])}
${recorded(d.rec,d)}
${tr?`<h2>Did Umber Finch run on this computer?</h2><p><b>${esc(tr.verdict)}</b></p><p class="soft">Umber Finch is the hidden device check that was in Claude Desktop in December 2026. An update removes the program but can leave these traces. Looked in ${esc(tr.dir)}.</p>${tr.files.length?table(['File left behind','Last changed','What it means'],tr.files.map(f=>[esc(f.name),esc(when(f.date)),esc(f.meaning)]),['26%','22%','52%']):''}${tr.lines.length?`<h3>Lines in Claude’s log files</h3>${tr.lines.slice(0,12).map(l=>`<div class="ev"><b>${esc(l.file)}</b><code>${esc(l.text)}</code></div>`).join('')}`:tr.looked?`<p>${tr.hasLogs?`${many(tr.logs,'log file was','log files were')} searched and none of them names the check.`:'No log files were found.'}${tr.unread?` ${many(tr.unread,'log file','log files')} could not be read.`:''}</p>`:''}`:''}
<h2>What changed since the last check?</h2>${changes(d.change)}
<h2>What was found</h2><p class="soft">The most serious come first. The evidence shows a few examples. Every example kept is in the workbook.</p>
${d.findings.filter(f=>f.level>1).map(f=>`<article><h3>${esc(f.title)}</h3><p>${tag(f.level,level(f.level))}, in ${many(f.files,'file','files')}</p><p>${esc(f.text)}</p>${f.reason?`<p class="soft">${esc(f.reason)}</p>`:''}${f.did.length?`<p><b>Seen in the recording:</b> ${f.did.map(s=>esc(s.title[0].toLowerCase()+s.title.slice(1))+(s.examples[0]?` (${esc(s.examples[0])})`:'')).join('; ')}.</p>`:''}${f.prove?`<p><b>Would prove a problem:</b> ${esc(f.prove)}<br><b>Would clear it:</b> ${esc(f.clear)}</p>`:''}${f.ev.slice(0,3).map(e=>`<div class="ev"><b>${esc(e.path)}</b><code>${esc(e.text)}</code></div>`).join('')}</article>`).join('')||'<p>Nothing beyond what most apps have.</p>'}
${d.findings.some(f=>f.level===1)?`<h3>Common in most apps</h3>${ul(d.findings.filter(f=>f.level===1).map(f=>esc(f.title)+(f.engine?' (only in the built-in browser that many apps share)':'')),'')}`:''}
${d.missing.length?`<h3>Looked for and not found</h3>${ul(d.missing.map(esc),'')}`:''}
<h2>Features the maker can switch from afar</h2>${r.sw.length?`<p>${many(r.sw.length,'switch was','switches were')} found. The maker’s servers can set each one for your account without an update. Being here does not mean it is on for you, and most are ordinary tests or safety stops.</p><p class="soft">Makers often replace the name with a number. The name could be put back for ${n(d.named)}. ${n(d.noclue)} give no clue at all. The groups below are chosen from nearby words, so they are hints and can be wrong. The workbook lists every switch.</p>
${table(['Group','Switches'],d.groups.map(g=>[esc(g.title),n(g.list.length)]),['70%','30%'])}${d.groups.filter(g=>g.list.length).map(g=>`<h3>${esc(g.title)}</h3>${ul(some(g.list,12,sw,'Switches'),'')}`).join('')}`:'<p>None were readable in these files.</p>'}
${d.cases.length?`<h2>How the company treats people</h2><p class="soft">Public cases, each with its source. They were last checked on the date shown, so there may be news since.</p>${d.cases.map(c=>`<article><h3>${esc(c.title)}</h3><p class="soft">${esc(c.when)}. ${esc(c.status)}. Checked ${esc(c.asked)}.</p>${ul(c.claims.map(x=>`<b>${esc(x.kind)}.</b> ${esc(x.text)} (${link(x.url,x.source)})`),'')}</article>`).join('')}`:''}
<h2>Details for checking</h2><h3>Parts that could not be opened</h3>${ul(r.closed.slice(0,40).map(c=>`<b>${esc(c.path)}</b>. ${esc(c.why)}`),'None. Everything was opened.')}
<h3>Free software it uses</h3><p>${r.oss?`${many(r.oss.n,'package','packages')}, ${n(r.oss.m)} without a licence text beside ${r.oss.m===1?'it':'them'}${r.oss.notices?'. The app has a general credits file':''}.`:'No separate packages were visible.'}</p>
<h3>Web addresses named in the app</h3><p>${many(r.hosts.length,'address','addresses')}${r.hosts.length>=300?' (only the most frequent are kept)':''}, listed in the workbook. The app may never contact some of them.</p>
<h3>Settings that may switch off tracking</h3><p class="soft">Advanced. Check the maker’s help page before using them.</p>${ul(r.off.map(esc),'None found.')}
<h3>Digital fingerprints (SHA-256) of the suspicious files</h3>${r.sha.length?r.sha.map(x=>`<div class="ev"><b>${esc(x[0])}</b><code>${esc(x[1])}</code></div>`).join(''):'<p class="soft">No suspicious files to fingerprint.</p>'}
<p class="soft" style="margin-top:28px">Made by AI app X-ray ${esc(r.by)}. The program was written with Claude, which is made by Anthropic, one of the companies it checks.</p></body></html>`}
