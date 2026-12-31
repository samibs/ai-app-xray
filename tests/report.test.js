import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdirSync,readFileSync,readdirSync,statSync,symlinkSync,writeFileSync} from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';
import {inflateRawSync} from 'node:zlib';
import {compare} from '../src/compare.js';
import {pageNumbers} from '../src/report/pages.js';
import {findBrowser} from '../src/report/pdf.js';
import {umberTraces} from '../src/traces.js';
import {app,look,sealed,temp} from './helpers.js';

const XRAY=fileURLToPath(new URL('../xray.js',import.meta.url)),run=(...a)=>spawnSync(process.execPath,[XRAY,...a],{encoding:'utf8'});
// reads one page out of the workbook, which also proves that the zip structure is right
function sheet(file,name){const b=readFileSync(file);let e=b.length-22,p=b.readUInt32LE(e+16);for(let i=b.readUInt16LE(e+10);i--;){const n=b.readUInt16LE(p+28),k=b.toString('utf8',p+46,p+46+n),at=b.readUInt32LE(p+42);if(k===name)return inflateRawSync(b.subarray(at+30+n,at+30+n+b.readUInt32LE(p+20))).toString();p+=46+n+b.readUInt16LE(p+30)+b.readUInt16LE(p+32)}}

test('from check to report to comparison',()=>{const out=temp(),nasty='<img src=x onerror=alert(1)>';
 const a=run('check',app({'main.js':"ws.onmessage=(e)=>{child_process.exec(e.data)}//"+nasty,'secret.dat':sealed()}),'--out',out,'--no-pdf');assert.equal(a.status,0,a.stderr);assert.match(a.stdout,/Action needed/);
 const b=run('check',app({'package.json':'{"name":"demo","version":"2.0.0"}','main.js':'=1+1'}),'--out',out,'--no-pdf');assert.match(b.stdout,/Since demo 1\.0\.0/);
 const l=run('list','--out',out);assert.match(l.stdout,/1 .*demo 2\.0\.0[\s\S]*2 .*demo 1\.0\.0/);assert.equal(run('compare','2','1','--out',out,'--no-pdf').status,0);
 const folders=readdirSync(path.join(out,'reports')).sort(),first=path.join(out,'reports',folders[0]),page=readFileSync(path.join(first,'report.html'),'utf8');
 assert.ok(!page.includes(nasty),'text from an app must not become part of the page');assert.ok(!/<script/i.test(page));assert.match(page,/Recommended actions/);
 const second=readFileSync(path.join(out,'reports',folders[1],'report.html'),'utf8');assert.match(second,/Findings no longer present/);assert.match(sheet(path.join(out,'reports',folders[1],'details.xlsx'),'xl/worksheets/sheet12.xml'),/secret\.dat/);
 assert.match(sheet(path.join(first,'details.xlsx'),'xl/worksheets/sheet4.xml'),/Runs what someone else sends it/);assert.ok(!sheet(path.join(first,'details.xlsx'),'xl/worksheets/sheet4.xml').includes('<f>'))});

test('the PDF is made',{skip:findBrowser()?false:'no browser here'},()=>{const out=temp(),a=run('check',app({'main.js':'x'}),'--out',out);const f=/Report: (.*\.pdf)/.exec(a.stdout);assert.ok(f,a.stdout);const b=readFileSync(f[1]);assert.equal(b.toString('latin1',0,5),'%PDF-');const at=pageNumbers(b);assert.ok(at.get('summary')>=3&&at.get('method')>at.get('summary'),'page numbers');assert.match(readFileSync(f[1].replace('.pdf','.html'),'utf8'),new RegExp('<i>'+at.get('method')+'</i>'))});

test('a comparison shows what is new and gone',async()=>{const a=await look({'main.js':'x','old.bin':sealed()}),b=await look({'main.js':'x','new.bin':sealed()}),c=compare(b,a);assert.deepEqual([c.files.added.map(x=>x[0]),c.files.gone.map(x=>x[0])],[['new.bin'],['old.bin']])});

test('mistakes get a clear answer',()=>{for(const[a,m]of[[['check'],/Name the folder/],[['check','/no/such'],/does not exist/],[['dance'],/not a command/],[['compare','1','1','--out',temp()],/two different numbers/],[['--wrong'],/Unknown option/],[['check',temp()],/is empty/],[['check',app({'main.js':'x'}),'--out',temp(),'--no-pdf','--logo','/no/logo.svg'],/logo .* does not exist/]]){const r=run(...a);assert.equal(r.status,1);assert.match(r.stderr,m);assert.ok(!r.stderr.includes('    at '),r.stderr)}});

test('links are not followed out of the folder',()=>{const d=app({'main.js':'x'}),o=temp();writeFileSync(path.join(o,'private.js'),"s.onmessage=e=>{eval(e.data)}");symlinkSync(o,path.join(d,'out'));assert.doesNotMatch(run('check',d,'--out',temp(),'--no-pdf').stdout,/backdoor/)});

test('Umber Finch traces are read correctly',{skip:process.platform!=='linux'},async()=>{const d=temp();
 assert.match((await umberTraces(d)).verdict,/No trace/);mkdirSync(path.join(d,'logs'));writeFileSync(path.join(d,'logs','main.log'),'private line\n2026-12-20 [info] [umber-finch] worker forked\n');
 let t=await umberTraces(d);assert.match(t.verdict,/started and unlocked/);assert.equal(t.lines.length,1);assert.ok(!JSON.stringify(t).includes('private line'));
 writeFileSync(path.join(d,'umber-finch.json'),'{}');writeFileSync(path.join(d,'umber-finch-3.json'),'{}');t=await umberTraces(d);assert.match(t.verdict,/accepted a report/);assert.equal(t.files.length,2);
 assert.equal((await umberTraces(path.join(d,'none'))).looked,false)});

test('the public edition holds nothing about the person or the computer',async()=>{const r=await look({'main.js':'x'}),{content}=await import('../src/report/content.js'),{html}=await import('../src/report/html.js');r.folder='/home/jane/app';r.app='claude';r.traces={looked:true,dir:'/home/jane/.config/Claude',files:[],lines:[{file:'a.log',text:'jane line'}],hasLogs:true,logs:1,verdict:'v'};
 const rec={id:Date.now(),seconds:60,full:true,started:true,waiting:[],asked:[{name:'jane-server.example',times:1,first:0},{name:'claude.ai',times:1,first:0}],urls:[],files:[],programs:[{command:'/home/jane/bin/tool --user jane',times:1}],note:null,blocked:0,signs:[{id:'keys',title:'Opened a key',reason:'',proves:['secrets'],times:3,first:1,examples:['/home/jane/.ssh/id']}],addresses:[{to:'157.90.1.2',port:22,names:[],whose:'Unknown',place:'internet',times:1},{to:'203.0.113.7',port:443,names:[],whose:'Unknown',place:'internet',times:1},{to:'140.82.121.6',port:443,names:[],whose:'Unknown',place:'internet',times:1}]};
 const pub=html(content(r,null,rec,{public:true})),full=html(content(r,null,rec));assert.doesNotMatch(pub,/jane|157\.90|203\.0|workbook/);assert.match(pub,/GitHub/);assert.match(pub,/claude\.ai/);assert.match(full,/157\.90/);assert.match(full,/SSH/)});
