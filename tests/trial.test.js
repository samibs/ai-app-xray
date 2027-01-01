// starting a new version on a throw-away computer, and judging the result on another one
import assert from 'node:assert/strict';
import {existsSync,mkdirSync,readFileSync,readdirSync,rmSync,writeFileSync} from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {FILES} from '../src/record/signs.js';
import {accept,pending,startLetter,startNews,trial} from '../src/trial.js';
import {watch} from '../src/watch.js';
import {temp} from './helpers.js';
import {deb,shop,tools} from './helpers-releases.js';

const skip=(process.platform!=='linux'||!tools)&&'needs Linux, gpg and dpkg-deb';
const APP="setTimeout(()=>{require('child_process').spawn('sleep',['1']);require('fs').readFileSync('/etc/hostname')},800);setInterval(()=>{},1000)";
const rec=(version,more={})=>({kind:'recording',id:1798750000000,app:'claude',pkg:{name:'Claude for Linux',version},version,by:'1',seconds:60,full:true,asked:[],signs:[],programs:[],files:[],addresses:[],urls:[],waiting:[],...more}),url=host=>({method:'GET',host,path:'/',times:1});

test('from a new version to a recording in the record',{skip},async()=>{const d=temp(),s=await shop(d),home=path.join(d,'history'),out=path.join(d,'tried'),channels=[s.linux],quiet=()=>{};try{
 const app=v=>deb(d,v,{'claude-desktop':readFileSync(process.execPath),'app.js':APP,'resources/package.json':`{"name":"Claude","version":"${v}"}`});s.offer({'1.0.0':app('1.0.0')});
 await watch({home,channels,online:false,makePdf:false,say:quiet});assert.deepEqual(await pending(home,channels),['claude-linux@1.0.0']);
 // the stand-in for the app is Node itself, so it is told which script to run
 const make=async()=>trial({wanted:['claude-linux@1.0.0'],out,minutes:.1,channels,dirs:[path.join(d,'profile')],say:quiet,options:{args:['-e',APP]}});await make();
 const x=JSON.parse(readFileSync(path.join(out,'claude-linux@1.0.0.json'),'utf8'));assert.equal(x.failed||'','');assert.ok(x.programs.some(p=>/sleep/.test(p.command)));assert.ok(!JSON.stringify(x).includes('xray-try-'),'no temporary folder names');
 writeFileSync(path.join(out,'claude-linux@9.9.9.json'),JSON.stringify(rec('9.9.9')));writeFileSync(path.join(out,'..evil.json'),'{}');
 const done=await accept({home,from:out,channels,makePdf:false,say:quiet});assert.deepEqual(done.map(x=>x.version),['1.0.0']);assert.deepEqual(readdirSync(path.join(home,'recordings/claude-linux')),['1.0.0.json']);
 assert.match(readFileSync(path.join(home,'letters/start-claude-linux-1.0.0.md'),'utf8'),/when started: first recording[\s\S]*Nobody signed in[\s\S]*`sleep`/);assert.match(readFileSync(path.join(home,'README.md'),'utf8'),/When it was started without signing in/);assert.deepEqual(await pending(home,channels),[]);
 // a later run of the watcher keeps that table
 await watch({home,channels,online:false,makePdf:false,say:quiet});assert.match(readFileSync(path.join(home,'README.md'),'utf8'),/When it was started/)}finally{s.close();rmSync(d,{recursive:true,force:true})}});
test('an app that does not start is written down and not tried for ever',{skip},async()=>{const d=temp(),s=await shop(d),home=path.join(d,'history'),out=path.join(d,'tried'),channels=[s.linux],say=()=>{};try{s.offer({'1.0.0':deb(d,'1.0.0',{'claude-desktop':'#!/bin/sh\nexit 1\n','resources/package.json':'{"name":"Claude","version":"1.0.0"}'})});await watch({home,channels,online:false,makePdf:false,say});await trial({wanted:await pending(home,channels),out,minutes:.05,channels,say});const done=await accept({home,from:out,channels,makePdf:false,say});assert.equal(done[0].level,'failed');assert.deepEqual(await pending(home,channels),[]);assert.match(readFileSync(path.join(home,'README.md'),'utf8'),/Did not start/)}finally{s.close();rmSync(d,{recursive:true,force:true})}});
test('a damaged result of the other computer is refused',async()=>{const home=temp(),from=temp(),v=path.join(home,'versions/claude-linux');mkdirSync(v,{recursive:true});writeFileSync(path.join(v,'1.0.0.json'),JSON.stringify({pkg:{version:'1.0.0'},app:'claude'}));try{for(const bad of['{',JSON.stringify(rec('1.0.1')),JSON.stringify({...rec('1.0.0'),app:'chatgpt'}),JSON.stringify({...rec('1.0.0'),urls:'x'})]){writeFileSync(path.join(from,'claude-linux@1.0.0.json'),bad);assert.deepEqual(await accept({home,from,say:()=>{}}),[])}assert.ok(!existsSync(path.join(home,'recordings')))}finally{for(const x of[home,from])rmSync(x,{recursive:true,force:true})}});
test('only what is new for this app is told',()=>{const a=rec('1.0.0',{urls:[url('claude.ai')]});
 assert.equal(startNews(rec('1.1.0',{urls:[url('claude.ai'),url('api.anthropic.com'),url('redirector.gvt1.com')]}),[a]).level,'quiet');
 const n=startNews(rec('1.1.0',{urls:[url('claude.ai'),url('tracker.example.com')]}),[a]);assert.deepEqual([n.level,n.hosts],['look',['tracker.example.com']]);
 assert.equal(startNews(rec('1.1.0',{signs:[{id:'outside',title:'x',examples:[]}]}),[a]).level,'alarm');
 assert.equal(startNews(rec('1.2.0',{later:{found:[{id:'claude:summit',only:true}]}}),[a]).level,'alarm');assert.equal(startNews(rec('1.2.0',{later:{found:[{id:'claude:usage',only:false}]}}),[a]).level,'quiet')});
test('random address names are not news, and a company behind the supplier’s name is',()=>{const a=rec('1.0.0',{urls:[url('da2fd811c1bf.w.hcaptcha.com')]});assert.equal(startNews(rec('1.1.0',{urls:[url('7e44891fd492.w.hcaptcha.com')]}),[a]).level,'quiet');const n=startNews(rec('1.1.0',{asked:[{name:'s-cdn.anthropic.com',times:1,first:1}]}),[a]);assert.equal(n.level,'look');assert.match(startLetter({name:'Claude for Linux'},rec('1.1.0',{asked:[{name:'s-cdn.anthropic.com',times:1,first:1}]}),n),/other companies[^\n]*\n\n- `s-cdn\.anthropic\.com`, which leads to Sift/)});
test('make and model are not a unique number',()=>{const t=id=>FILES.filter(s=>s[4].test('/sys/devices/virtual/dmi/id/'+id)).map(s=>s[0]);assert.deepEqual([t('product_name'),t('sys_vendor'),t('product_uuid'),t('board_serial')],[['model'],['model'],['computerid'],['computerid']])});
test('names inside the own network are not addresses of the app',async()=>{const{hosts}=await import('../src/trial.js');assert.deepEqual(hosts(rec('1.0.0',{asked:[{name:'ip-10-0-1-2.us-west-2.compute.internal'},{name:'api.openai.com'},{name:'printer.local'}]})),['api.openai.com'])});
