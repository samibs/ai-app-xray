// what is published: the file and the finding, not the code of the app
import assert from 'node:assert/strict';
import test from 'node:test';
import {read} from '../src/cache.js';
import {slim} from '../src/publish.js';
import {content} from '../src/report/content.js';
import {html} from '../src/report/html.js';
import {headline,rules} from '../src/rules.js';
import {look} from './helpers.js';

test('the code is left out and the result stays the same',async()=>{const r=await look({'main.js':'secretMarker(powerMonitor.getSystemIdleTime());new Function(secretMarker2)();require("fs").readFileSync(home+"/.ssh/id_rsa");fetch("https://x.example/growthbook")','part.js':'WebAssembly.instantiate(secretMarker3)'}),s=JSON.parse(JSON.stringify(slim(r)));
 assert.equal(headline(s),headline(r));assert.deepEqual(rules(s),rules(r));assert.ok(!/secretMarker/.test(JSON.stringify(s)));assert.ok(s.found.every(f=>f.ev.every(e=>e.path&&e.text==='')));assert.equal(slim(s),s);
 const page=html(content(s,null));assert.match(page,/main\.js/);assert.match(page,/belongs to the supplier and is left out/);assert.doesNotMatch(page,/secretMarker/)});
test('field names are kept, values and odd names are not',()=>{const x=read('https://s-cdn.anthropic.com/images/1.gif?screen=1920&tz=60&ui=person-1&1798750000=1&a%20private%20title=2');assert.deepEqual(x.names,['screen','tz','ui']);assert.equal(x.fields,5);assert.ok(!JSON.stringify(x.names).includes('person'))});
