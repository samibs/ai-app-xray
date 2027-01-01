// the supplier's own script that starts an outside service
import assert from 'node:assert/strict';
import test from 'node:test';
import {starter,starters,tells} from '../src/knowledge/starter.js';
import {content} from '../src/report/content.js';
import {html} from '../src/report/html.js';
import {look} from './helpers.js';
const S='var o=["q","prompt","path"];function j(e){return e.includes("taint:hipaa_regulated")}function M(u,k){u.push(["_setAccount",k]),u.push(["_setTrackerUrl",k]),u.push(["_setRedactedQueryParams",o]),u.push(["_setUserId",n])}';
test('reads what the starting script hides and for whom it runs',()=>{const s=starter(S,'a.js');assert.deepEqual(s,{path:'a.js',hidden:3,account:true,health:true,title:false,staff:false,off:false});assert.match(tells(s).join(' '),/3 kinds.*No rule about chat titles.*not for health-care.*No exemption/s);assert.equal(starter('let a=1'),null);assert.equal(starter('x.beaconKey_;"_setTrackerUrl"'),null,'not the script of Sift itself')});
test('a staff check far away in a large file is not taken for a rule about Sift',()=>{const far='f(e.endsWith("@anthropic.com"));'+' '.repeat(9000);assert.equal(starter(far+S).staff,false);assert.equal(starter('if(e.endsWith("@anthropic.com"))return;'+S).staff,true);assert.equal(starter('if(r.titleCarriesUserContent)return;'+S).title,true)});
test('the report shows it without any code',async()=>{const list=await starters([{path:'Downloaded later/x.example/sift-1.js',blob:new Blob([S])},{path:'b.js',blob:new Blob(['1'])}]);assert.equal(list.length,1);const r=await look({'main.js':'let a=1'});r.app='claude';r.outside=[];r.cache={looked:true,files:1,others:[],services:[{service:'Sift',address:'s-cdn.anthropic.com',requests:1,scripts:1,first:1,last:1,titles:0,chats:0,accounts:0,fields:6,names:['a','b','c','d','e','f'],means:{a:'title'},starts:list}]};
 for(const o of[{},{public:true}]){const page=html(content(r,null,null,o));assert.match(page,/How the supplier starts Sift/);assert.match(page,/sift-1\.js/);assert.doesNotMatch(page,/_setTrackerUrl|hipaa/)}});
