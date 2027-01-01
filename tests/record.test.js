import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {copyFileSync,mkdirSync,readdirSync,rmSync,rmdirSync,writeFileSync} from 'node:fs';
import {createServer} from 'node:http';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {hide,nameAddresses,record} from '../src/record/index.js';
import {netlog} from '../src/record/netlog.js';
import {ip} from '../src/record/proc.js';
import {reader} from '../src/record/strace.js';
import {html} from '../src/report/html.js';
import {content} from '../src/report/content.js';
import {look,temp} from './helpers.js';

const lines=(...l)=>{const out=[],r=reader(e=>out.push(e));l.forEach(x=>r(x));return out};
test('reads strace lines, also when they are cut in two',()=>{
 assert.deepEqual(lines('[pid  7] openat(AT_FDCWD</h>, "a b", O_RDONLY|O_CLOEXEC) = 5</h/a b>')[0],{type:'file',pid:7,path:'/h/a b',ok:true,write:false});
 assert.equal(lines('[pid 7] openat(AT_FDCWD</h>, "x", O_WRONLY|O_CREAT, 0666 <unfinished ...>','[pid 8] execve("/bin/ls", ["ls"], 0x1 /* 9 vars */) = 0','[pid 7] <... openat resumed>)            = -1 ENOENT (No such file or directory)').find(e=>e.type==='file').ok,false);
 assert.deepEqual(lines('connect(3<TCP:[1]>, {sa_family=AF_INET, sin_port=htons(443), sin_addr=inet_addr("1.2.3.4")}, 16) = -1 EINPROGRESS (Operation now in progress)')[0],{type:'address',pid:0,to:'1.2.3.4',port:443,ok:true,ino:'1',kind:'tcp'});
 assert.equal(lines(String.raw`sendto(5<UDP:[1]>, "\253\1\1\0\0\1\0\0\0\0\0\0\6claude\2ai\0\0\1\0\1", 27, MSG_NOSIGNAL, NULL, 0) = 27`).find(e=>e.type==='name').name,'claude.ai');
 assert.equal(lines(String.raw`sendto(9<UNIX>, "{\"method\":\"io.systemd.Resolve.ResolveHostname\",\"parameters\":{\"name\":\"api.x.com\",\"flags\":0}}\0", 90, 0, NULL, 0) = 90`)[0].name,'api.x.com');
 assert.equal(lines(String.raw`sendto(5<TCP>, "\27\3\3\0\0\1\0\0private text", 22, 0, NULL, 0) = 22`).length,0)});
test('reads numeric addresses',()=>{assert.equal(ip('0100007F'),'127.0.0.1');assert.equal(ip('0000000000000000FFFF000001020304'),'4.3.2.1');assert.equal(ip('B80D0120000000000000000001000000'),'2001:db8::1')});
test('hides secrets in commands',()=>{assert.ok(!/hunter2|abc123/.test(hide('/bin/x --password=hunter2 --api-key abc123')))});
test('keeps addresses from a network log without the private part',async()=>{const f=path.join(temp(),'n.json');writeFileSync(f,'{"constants":{"logEventTypes":{"URL_REQUEST_START_JOB":2}},\n"events": [\n{"params":{"method":"POST","url":"https://a.com/api?code=private"},"phase":1,"time":"1","type":2},\n{"params":{"address":"9.9.9.9:443"},"type":5},');const n=await netlog(f);assert.deepEqual(n.urls,[{method:'POST',host:'a.com',port:'',path:'/api',times:1}]);assert.ok(n.ips.has('9.9.9.9'))});

const APP=`const fs=require('fs'),cp=require('child_process'),net=require('net');if(process.argv.some(a=>a.startsWith('--log-net-log'))){console.error('demo: refusing to start with a log');process.exit(1)}
setTimeout(()=>{globalThis.k=fs.openSync(process.env.SECRET,'r');cp.spawn('sleep',['2','--token=topsecret']);globalThis.s=net.connect(+process.env.PORT,'127.0.0.1');s.on('error',()=>{})},700);setInterval(()=>{},1000)`;
test('records a running app from start to stop',{skip:process.platform!=='linux'},async t=>{const d=path.join(temp(),'demo'),bin=path.join(d,'demo');mkdirSync(d);copyFileSync(process.execPath,bin);writeFileSync(path.join(d,'app.js'),APP);
 const secret=path.join(os.homedir(),'.aws','xray-test');mkdirSync(path.dirname(secret),{recursive:true});writeFileSync(secret,'x');t.after(()=>{rmSync(secret,{force:true});try{rmdirSync(path.dirname(secret))}catch{}});
 const web=createServer().listen(0,'127.0.0.1');await new Promise(r=>web.on('listening',r));const env={...process.env,SECRET:secret,PORT:String(web.address().port)},left=()=>readdirSync('/tmp').filter(f=>f.startsWith('xray-rec-')).length,was=left();
 const x=await nameAddresses(await record({id:'claude',path:d,bin},{minutes:.1,args:[path.join(d,'app.js')],env}));
 assert.ok(x.started);assert.ok(x.signs.some(s=>s.id==='keys'),'the key file');assert.ok(x.programs.some(p=>/sleep 2/.test(p.command)));assert.ok(!JSON.stringify(x).includes('topsecret'));assert.ok(x.addresses.some(a=>a.whose==='Inside this computer'));assert.equal(left(),was,'no temporary files left');
 const child=spawn(bin,[path.join(d,'app.js')],{env,stdio:'ignore'});await new Promise(r=>setTimeout(r,300));const y=await record({id:'claude',path:d,bin},{minutes:.05,env});assert.equal(y.started,false);assert.equal(child.exitCode,null,'an app that was already open stays open');assert.ok(y.signs.some(s=>s.id==='keys'));child.kill();web.close();
 const r=await look({'main.js':'fs.readFileSync(home+"/.ssh/id_rsa")'}),page=html(content(r,null,x));assert.match(page,/class="state did"/);assert.match(page,/Seen in the recording/);assert.doesNotMatch(html(content(r,null)),/<h3>Behaviour on the watch list/)});
