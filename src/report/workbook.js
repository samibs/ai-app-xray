// What goes on each sheet of the workbook.
import {level} from './content.js';
import {SWG,swIn} from '../rules.js';
import {xlsx} from './xlsx.js';

export function workbook(d){const{r,change:c}=d,t=r.traces,both=(kind,x,f)=>x?[...x.added.map(v=>['New',kind,...f(v)]),...x.gone.map(v=>['Gone',kind,...f(v)])]:[];
 return xlsx([
  {name:'Summary',widths:[34,110],head:['Question','Answer'],rows:[['App',d.name],['Result',d.headline],...(d.version?[['About this version',d.version]]:[]),['Checked on',d.date],['Folder that was read',r.folder],['Files read',r.files],['Amount read',d.size],['Parts that could not be opened',r.closed.length],...(t?[['Did Umber Finch run on this computer?',t.verdict]]:[]),['Compared with',c?`${c.from.label}, checked ${new Date(c.from.id).toISOString().slice(0,16).replace('T',' ')} UTC`:'No earlier check'],['Remote switches found',r.sw.length],['Version of this program',r.by],['How to read this','A result is a reason to ask the maker, not proof of wrongdoing. This shows what the app contains, not what it did or sent.']]},
  {name:'Rules',widths:[52,18,100],head:['Rule','Answer','Why'],rows:d.rules.map(x=>[x.name,x.answer,x.why])},
  {name:'Findings',widths:[16,46,60,60,12,60,90],head:['How serious','What was found','What it means','Possible ordinary reason','Files','File with an example','The example'],rows:d.findings.flatMap(f=>f.ev.map(e=>[level(f.level),f.title,f.text,f.reason.replace(/^Possible ordinary reason: /,''),f.files,e.path,e.text]))},
  {name:'Changes',widths:[10,26,60,90],head:['Change','Kind','Name','More'],rows:c?[...c.rules.map(x=>['Changed','Answer to a rule',x.name,`Before: ${x.before}. Now: ${x.now}.`]),...both('Sign',c.signs,v=>[v,'']),...both('Remote switch',c.switches,v=>[v[1]||'Number '+v[0],[v[1]&&'Number '+v[0],v[2],v[3]].filter(Boolean).join('; ')]),...both('Program or unusual file',c.files,v=>[v[0],v[1]+' bytes'+(v[2]===3?', look closely':'')]),...both('Web address',c.hosts,v=>[v,''])]:[]},
  {name:'Switches',widths:[14,44,44,80,46,12],head:['Number','Name, when known','Part of the code','Words next to it','Possible group','Times seen'],rows:r.sw.map(x=>[x[0],x[1],x[2],x[3],SWG.filter(g=>swIn(x,g[0])).map(g=>g[1]).join('; '),x[4]])},
  {name:'Traces',widths:[34,26,110],head:['File','Last changed','What it means or says'],rows:t?[...t.files.map(f=>[f.name,f.date,f.meaning]),...t.lines.map(l=>[l.file,'',l.text])]:[]},
  {name:'Company cases',widths:[50,16,100,24,70],head:['Case','Certainty','What is said','Source','Link'],rows:d.cases.flatMap(k=>k.claims.map(x=>[k.title,x.kind,x.text,x.source,x.url]))},
  {name:'Web addresses',widths:[60],head:['Address named in the app'],rows:r.hosts.map(h=>[h])},
  {name:'Programs and odd files',widths:[90,18,18],head:['File','Size in bytes','How serious'],rows:r.inv.map(x=>[x[0],x[1],x[2]?level(x[2]):''])},
  {name:'Not opened',widths:[80,80],head:['File','Why'],rows:r.closed.map(x=>[x.path,x.why])},
  {name:'Fingerprints',widths:[90,70],head:['File','SHA-256'],rows:r.sha}])}
