// what the short field names of an outside company stand for
import assert from 'node:assert/strict';
import test from 'node:test';
import {decode,explain,spoken} from '../src/knowledge/fields.js';
import {content} from '../src/report/content.js';
import {html} from '../src/report/html.js';
import {look} from './helpers.js';
const SCRIPT='x=function(e){return{fph:t,fsh:e.screenResolution.value[1],fsw:n,fvch:V(e.videoCard.value),fte:e.touchSupport.value.touchEvent,ft:e.timezone.value,pfe:(Object.values(e)||[]).reduce(1)}};K=function(e){return{bk:e.beaconKey_,uu:e.userUuid_,t:e.title_,ui:e.userId_,sri:"0",nw:e.brandNew_,wd:e.webdriver_}};_trackPageview;l+="&z=z"';
test('reads the meaning of each field from the script itself',()=>{const m=decode(SCRIPT);assert.deepEqual(m,{bk:'beaconKey',uu:'userUuid',t:'title',ui:'userId',sri:'fixed',nw:'brandNew',wd:'webdriver',fph:'plugins',fsh:'screenResolution',fsw:'screenResolution',fvch:'videoCard',fte:'touchSupport',ft:'timezone',pfe:'duration',z:'fixed'});assert.deepEqual(decode('const a={bk:e.other}'),{});
 assert.equal(decode(SCRIPT.replace('t:e.title_','t:e.online_')).t,'online','follows a change in the script');for(const v of['"1"',"'on'",'!0','1'])assert.equal(decode(SCRIPT.replace('sri:"0"','sri:'+v)).sri,'fixed')});
test('never guesses a field that the script does not explain',()=>{const e=explain(['uu','nw','zz','constructor'],decode(SCRIPT));assert.deepEqual(e.unknown,['nw','zz','constructor']);assert.match(spoken(e.groups[0]),/four years/);assert.ok(e.absent.some(a=>a.code==='ui'));assert.deepEqual(explain(['uu'],{}).unknown,['uu'])});
test('shows the fields in both editions of the report',async()=>{const r=await look({'main.js':'let a=1'}),names=['bk','uu','t','sri','wd','ft','nw'];r.app='claude';r.outside=[];r.cache={looked:true,files:1,others:[],services:[{service:'Sift',address:'s-cdn.anthropic.com',requests:1,scripts:1,first:1,last:1,titles:0,chats:0,accounts:0,fields:7,names,means:decode(SCRIPT)}]};
 for(const about of[{},{public:true}]){const page=html(content(r,null,null,about));assert.match(page,/What one request to Sift contains/);assert.match(page,/had 7 fields/);assert.match(page,/not explained by the script: nw/);assert.match(page,/account number \(after signing in\)/)}});
