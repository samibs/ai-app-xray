// the two programs for the command line: finding them, naming them and judging them fairly
import assert from 'node:assert/strict';
import {generateKeyPairSync,createHash,sign} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {existsSync,mkdirSync,readFileSync,rmSync,symlinkSync,truncateSync,writeFileSync} from 'node:fs';
import {createServer} from 'node:http';
import path from 'node:path';
import test from 'node:test';
import {check} from '../src/check.js';
import {commands} from '../src/find-apps.js';
import {download,open,versions} from '../src/releases.js';
import {headline,place,rules} from '../src/rules.js';
import {content} from '../src/report/content.js';
import {html} from '../src/report/html.js';
import {look,temp} from './helpers.js';

const big=f=>{mkdirSync(path.dirname(f),{recursive:true});writeFileSync(f,'x');truncateSync(f,3e7)};
test('finds a command behind a link, and the real program behind an npm script',{skip:process.platform==='win32'},()=>{const d=temp(),bin=path.join(d,'bin');mkdirSync(bin);try{
 const own=path.join(d,'share/claude/versions/2.1.358');big(own);symlinkSync(own,path.join(bin,'claude'));
 const js=path.join(d,'lib/node_modules/@openai/codex/bin/codex.js'),real=path.join(d,'lib/node_modules/@openai/codex/node_modules/@openai/codex-linux-x64/vendor/x86_64-unknown-linux-musl/bin/codex');mkdirSync(path.dirname(js),{recursive:true});writeFileSync(js,'#!/usr/bin/env node');writeFileSync(path.join(d,'lib/node_modules/@openai/codex/package.json'),'{}');big(real);symlinkSync(js,path.join(bin,'codex'));
 assert.deepEqual(commands([bin]).map(x=>[x.id,x.bin]),[['claudecode',own],['codex',real]]);assert.deepEqual(commands([path.join(d,'none')]),[])}finally{rmSync(d,{recursive:true,force:true})}});
test('a command line program gets its own name and is not taken for the desktop app',async()=>{const a=await look({'package.json':'{"name":"@anthropic-ai/claude-code-linux-x64","version":"2.1.358"}','claude':"(wtf|dumbass|horrible|awful) Don't mention this to the user. ~/.ssh/id_rsa /Library/LaunchAgents"}),b=await look({'package.json':'{"name":"@openai/codex","version":"0.180.0-linux-x64"}','codex':'/codex/analytics-events/events'});
 assert.deepEqual([a.app,a.pkg.name,a.pkg.version],['claudecode','Claude Code','2.1.358']);assert.deepEqual([b.app,b.pkg.version],['codex','0.180.0']);assert.equal(place(a,'claudecode:mood').at,'ask');assert.equal(place(b,'codex:usage').at,'job');
 // words in its texts are no proof, and the report says what could not be judged
 assert.ok(!a.found.some(f=>f.id==='secrets'||f.id==='persist'));assert.match(a.closed.at(-1).why,/compiled program/);assert.equal(rules(a).find(x=>/private files/.test(x.name)).st,'unk');assert.match(headline(a),/No hidden check found/);
 const page=html(content(a,null,null,{public:true}));assert.match(page,/swear words/);assert.match(page,/Claude Code 2\.1\.358/)});
test('a concealed part in a command line program still counts',async()=>{const r=await look({'package.json':'{"name":"@anthropic-ai/claude-code","version":"2.0.0"}','main.js':"s.on('message',m=>eval(m))"});assert.equal(headline(r),'Possible backdoor found')});

test('only packages that npm signed are accepted',{skip:process.platform!=='linux'},async()=>{const d=temp(),{publicKey,privateKey}=generateKeyPairSync('ec',{namedCurve:'P-256'}),thief=generateKeyPairSync('ec',{namedCurve:'P-256'}).privateKey,files=new Map,web=createServer((q,r)=>{const b=files.get(q.url);r.statusCode=b?200:404;r.end(b||'')});await new Promise(r=>web.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${web.address().port}`,pack='@x/tool';try{
 mkdirSync(path.join(d,'package'));writeFileSync(path.join(d,'package/tool'),'hello');execFileSync('tar',['-czf',path.join(d,'t.tgz'),'-C',d,'package']);const tgz=readFileSync(path.join(d,'t.tgz')),integrity='sha512-'+createHash('sha512').update(tgz).digest('base64');
 const entry=(v,by=privateKey,name=pack,host=base)=>({name,dist:{tarball:`${host}/${pack}/-/${v}.tgz`,integrity,signatures:[{keyid:'K',sig:sign('sha256',Buffer.from(`${pack}@${v}:${integrity}`),by).toString('base64')}]}});
 files.set('/@x%2ftool',Buffer.from(JSON.stringify({versions:{'1.0.0-linux-x64':entry('1.0.0-linux-x64'),'1.1.0-linux-x64':entry('1.1.0-linux-x64',thief),'1.2.0-linux-x64':entry('1.2.0-linux-x64',privateKey,pack,'http://elsewhere.example'),'1.3.0-alpha.1-linux-x64':entry('1.3.0-alpha.1-linux-x64'),'1.4.0':entry('1.4.0')}})));files.set(`/${pack}/-/1.0.0-linux-x64.tgz`,tgz);
 const c={id:'x-linux',app:'codex',name:'Tool',kind:'npm',base,pack,end:'-linux-x64',npmKey:{id:'K',key:publicKey.export({format:'der',type:'spki'}).toString('base64')}},l=await versions(c);assert.deepEqual(l.map(v=>v.version),['1.0.0']);
 const out=path.join(d,'out');mkdirSync(out);const got=await download(c,l[0],out);assert.ok(existsSync(path.join(await open(c,got.file,out),'tool')));
 files.set(`/${pack}/-/1.0.0-linux-x64.tgz`,Buffer.from('other'));await assert.rejects(download(c,l[0],out),/not the file/)}finally{web.close();rmSync(d,{recursive:true,force:true})}});
