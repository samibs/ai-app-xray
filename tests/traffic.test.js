// who received data, and how much
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {copyFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {createServer} from 'node:net';
import path from 'node:path';
import test from 'node:test';
import tls from 'node:tls';
import {flows,totals,wanted} from '../src/record/amount.js';
import {record} from '../src/record/index.js';
import {reader} from '../src/record/strace.js';
import {content} from '../src/report/content.js';
import {html} from '../src/report/html.js';
import {amount,got,traffic} from '../src/report/traffic.js';
import {look,temp} from './helpers.js';

const hello=name=>new Promise(r=>{const s=createServer(c=>c.once('data',b=>{r(b);c.destroy();s.close()})).listen(0,'127.0.0.1',()=>tls.connect({port:s.address().port,host:'127.0.0.1',servername:name}).on('error',()=>{}))});
test('reads the wanted name from a real secure greeting, and nothing from other data',async()=>{const b=await hello('s-cdn.anthropic.com');assert.equal(wanted(b),'s-cdn.anthropic.com');assert.equal(wanted(b.subarray(0,60)),'');assert.equal(wanted(Buffer.from('GET /private HTTP/1.1')),'')});
test('adds up what was sent on a connection',async()=>{const out=[],r=reader(e=>out.push(e)),b=await hello('claude.ai'),s=[...b].map(x=>'\\'+x.toString(8).padStart(3,'0')).join('').replace(/^\\026\\003/,'\\26\\3');
 r('[pid 5] connect(21<socket:[784]>, {sa_family=AF_INET, sin_port=htons(443), sin_addr=inet_addr("1.2.3.4")}, 16) = -1 EINPROGRESS (Operation now in progress)');r(`[pid 5] sendto(21<socket:[784]>, "${s}", ${b.length}, MSG_NOSIGNAL, NULL, 0) = ${b.length}`);r('[pid 5] sendto(21<socket:[784]>, "\\27\\3\\3\\0"..., 9000, MSG_NOSIGNAL, NULL, 0) = 9000');
 assert.equal(out[0].ino,'784');assert.deepEqual(out.slice(1).map(e=>[e.type,e.ino,e.bytes,e.wanted]),[['sent','784',b.length,'claude.ai'],['sent','784',9000,'']])});
test('reads the amounts of the system',()=>{const t=totals('ESTAB 0 0 10.0.0.2:5 1.2.3.4:443 users:(("x",pid=1,fd=2)) ino:77 sk:1 <-> cubic bytes_sent:900 bytes_retrans:100 bytes_acked:801 bytes_received:5000 segs_out:3\nESTAB 0 0 a b ino:0 sk:2');assert.deepEqual([...t],[['77',{sent:801,received:5000}]])});

const f=(names,sent,received,more={})=>({to:'34.1.1.1',port:443,kind:'tcp',times:1,first:2,place:'internet',names,sure:true,sent,received,...more});
const rec=()=>({kind:'recording',id:Date.now(),app:'claude',seconds:180,full:true,started:true,note:null,urlsKnown:false,asked:[],signs:[],programs:[],files:[],addresses:[],urls:[],waiting:[],measured:'both',leads:{'a.claude.ai':['x.cloudfront.net'],'m.anthropic.com':['in.segment.com']},
 flows:[f(['claude.ai'],50000,2e6),f(['s-cdn.anthropic.com'],9000,70000),f(['m.anthropic.com'],700,10),f(['a.claude.ai'],10,10),f(['my-own-server.example'],123,4),f([],0,0),f(['localhost.test'],5,5,{place:'here'})]});
test('names the company that really answers and keeps the reader’s own servers out of public reports',async()=>{const t=traffic(rec()),who=Object.fromEntries(t.rows.map(r=>[r.address,r.who]));assert.deepEqual(who,{'s-cdn.anthropic.com':'Sift','m.anthropic.com':'Segment','my-own-server.example':'my-own-server.example','claude.ai':'The supplier','a.claude.ai':'The supplier'});
 assert.equal(t.rows[0].kind,'watch');assert.equal(t.sent,59833);assert.equal(t.silent,1);assert.equal(traffic({app:'claude',flows:undefined}),null);
 const r=await look({'main.js':'let a=1'}),page=html(content({...r,app:'claude'},null,rec())),open=html(content({...r,app:'claude'},null,rec(),{public:true}));
 assert.match(page,/Who received data, and how much/);assert.match(page,/9\.0 KB went to Sift/);assert.match(page,/my-own-server/);assert.doesNotMatch(open,/my-own-server/);assert.match(open,/left out of this edition/)});
test('says when something could not be measured or named with certainty',()=>{const x=rec();x.flows=[f(['claude.ai','api.anthropic.com'],900,0,{sure:false,counted:false}),f(['claude.ai'],5,7)];const t=traffic(x);assert.deepEqual(t.rows.map(r=>[r.address,got(r)]),[['claude.ai or api.anthropic.com','Not measured'],['claude.ai','7 bytes']]);assert.ok(t.quick);
 const n=(o)=>({to:'1.1.1.1',port:443,kind:'tcp',name:'',first:1,sent:5,received:0,own:5,...o});const q=flows(new Map([['1',n({own:1500,small:1200,sent:1500})]]))[0];assert.deepEqual([q.sent,q.receipts],[300,1200]);assert.deepEqual(flows(new Map([['1',n()],['2',n({seen:true,received:9})]])).map(f=>[f.kind,f.counted,f.received]),[['udp',false,0],['tcp',true,9]])});
test('writes amounts in one way',()=>assert.deepEqual([0,999,1500,909000,5.4e6].map(amount),['0 bytes','999 bytes','1.5 KB','909 KB','5.4 MB']));
const has=n=>spawnSync('which',[n]).status===0;
test('measures a real connection while recording',{skip:process.platform!=='linux'||!has('ss')},async()=>{const d=path.join(temp(),'demo'),bin=path.join(d,'demo');mkdirSync(d);copyFileSync(process.execPath,bin);writeFileSync(path.join(d,'a.js'),`const s=require('net').connect(+process.env.PORT,'127.0.0.1');s.write(Buffer.alloc(50000));setInterval(()=>{},1000)`);
 const web=createServer(c=>{c.resume();c.write(Buffer.alloc(3000))}).listen(0,'127.0.0.1');await new Promise(r=>web.on('listening',r));const port=web.address().port,x=await record({id:'claude',path:d,bin},{minutes:.1,args:[path.join(d,'a.js')],env:{...process.env,PORT:String(port)}});web.close();
 const c=x.flows.find(f=>f.port===port);assert.ok(c.sent>=50000&&c.sent<50100,String(c.sent));assert.ok(c.received>=3000&&c.received<3100)});
test('recognises the supplier and Datadog by their address ranges',()=>{const x=rec();x.flows=[f([],1100000,5,{to:'160.79.104.10'}),f([],1776,0,{to:'34.149.66.165'}),f([],9,9,{to:'34.149.66.192'})];assert.deepEqual(traffic(x).rows.map(r=>[r.who,r.kind]),[['Datadog','watch'],['Not known','unknown'],['The supplier','supplier']]);x.app='chatgpt';assert.equal(traffic(x).rows.find(r=>r.address==='160.79.104.10').who,'Anthropic')});
