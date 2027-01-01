// outside companies that receive data under the supplier's own address
import assert from 'node:assert/strict';
import {mkdirSync,rmSync,writeFileSync} from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {study,verdict} from '../src/cache.js';
import {check} from '../src/check.js';
import {follow,outside} from '../src/outside.js';
import {place} from '../src/rules.js';
import {app,bad,look,temp} from './helpers.js';

const none=()=>{throw Object.assign(Error(),{code:'ENODATA'})},CLAUDE={'package.json':'{"name":"Claude","version":"20.0.0"}'};
const run=async(files,ask)=>{const d=app(files);try{return await check(d,{traces:false,ask})}finally{rmSync(path.dirname(d),{recursive:true,force:true})}};
test('Sift behind Anthropic’s address is reported as hidden, also without internet',async()=>{const r=await look({...CLAUDE,'a.js':'x={siftBeaconKey:"1",siftCdnHost:"s-cdn.anthropic.com"}'});assert.equal(place(r,'cloaked').at,'bad');assert.deepEqual(bad(r),['It says which companies receive data']);assert.equal(r.outside[0].service,'Sift')});
test('a disguised address nobody has reported is found by asking who answers',async()=>{const r=await run({...CLAUDE,'a.js':'go("https://metrics-7.anthropic.com/x")'},async h=>h==='metrics-7.anthropic.com'?['acme.fpjs.io']:none());assert.equal(place(r,'cloaked').at,'bad');assert.equal(r.outside[0].service,'Fingerprint')});
test('an address carried by a hosting company is not a disguise',async()=>{const r=await run({...CLAUDE,'a.js':'go("https://api.anthropic.com/x")'},async h=>h==='api.anthropic.com'?['d1.cloudfront.net']:none());assert.deepEqual(r.outside,[]);assert.deepEqual(bad(r),[])});
test('an outside company under its own name is not a disguise',async()=>assert.deepEqual(bad(await look({'a.js':'x={sentryUrl:"o1.ingest.sentry.io"}'})),[]));
test('a setting alone is a question, not an accusation',async()=>{const r=await look({'a.js':'x={sentryHost:"errors.demo.com"}'});assert.equal(place(r,'cloak').at,'ask');assert.deepEqual(bad(r),[])});
test('chains of names are followed to the end, and loops stop',async()=>{const n={'a.x.com':'b.y.com','b.y.com':'c.siftscience.com'},d=await follow(['a.x.com'],async h=>n[h]?[n[h]]:none());assert.equal(outside([],[],d)[0].service,'Sift');await follow(['l.x.com'],async h=>[h==='l.x.com'?'m.x.com':'l.x.com'])});
// a cache as Chromium writes it: header, key, then the answer
const entry=(url,date)=>{const key=Buffer.from('1/0/_dk_https://claude.ai https://claude.ai '+url),h=Buffer.alloc(24);h.writeUInt32LE(0xa7725c30,0);h.writeUInt32LE(0xfcfb6d1b,4);h.writeUInt32LE(5,8);h.writeUInt32LE(key.length,12);return Buffer.concat([h,key,Buffer.from('GIF89a\0HTTP/1.1 200\0date:'+date+'\0server:x\0')])};
test('the cache shows what was sent and keeps no title or account number',async()=>{const d=temp(),c=path.join(d,'Cache/Cache_Data');mkdirSync(c,{recursive:true});try{
 const u='https://s-cdn.anthropic.com/images/1.gif?S=sess-77&ui=acct-4242&u='+encodeURIComponent('https://claude.ai/chat/0b7e2f10-aaaa')+'&t=';
 writeFileSync(path.join(c,'a_0'),entry(u+'My%20private%20illness%20-%20Claude','Fri, 11 Sep 2026 10:00:00 GMT'));writeFileSync(path.join(c,'b_0'),entry(u+'Claude','Sat, 12 Dec 2026 10:00:00 GMT'));writeFileSync(path.join(c,'c_0'),entry('https://s-cdn.anthropic.com/s.js','Sat, 12 Dec 2026 10:00:00 GMT'));writeFileSync(path.join(c,'d_0'),entry('https://claude.ai/api/x','Sat, 12 Dec 2026 10:00:00 GMT'));
 const r=await study('claude',[d]),s=r.services[0];assert.deepEqual([s.service,s.requests,s.scripts,s.titles,s.accounts],['Sift',2,1,1,2]);assert.match(verdict(r),/2 requests to Sift.*from 11 September 2026 to 12 December 2026\. 1 carried a page title.*It was sent on 11 September 2026\. 1 request after that carried none/);assert.doesNotMatch(JSON.stringify(r),/illness|4242|sess-77|0b7e2f10/)}finally{rmSync(d,{recursive:true,force:true})}});
test('no cache is said plainly',async()=>assert.match(verdict(await study('claude',['/nowhere'])),/not found on this computer/));
test('a name service that is silent is asked only a few times, and the reason is kept',async()=>{let n=0;const d=await follow(Array.from({length:200},(_,i)=>`a${i}.x.com`),async()=>{n++;throw Object.assign(Error(),{code:'ETIMEOUT'})});assert.ok(n<40,String(n));assert.deepEqual([d.answered,d.why],[0,'ETIMEOUT'])});
