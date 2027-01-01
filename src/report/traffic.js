// Who received data during a recording, and how much: one row for each address and one for each company.
import {byHost,KNOWN,OWNERS,service} from '../knowledge/outside.js';
import {network} from '../record/owners.js';

const GOOGLE=/(?:^|\.)(?:google|googleapis|gvt1|gvt2|gstatic|googleusercontent)\.com$/,GITHUB=/(?:^|\.)(?:github|githubusercontent)\.com$/,PLAIN=/(?:^|\.)cloudflare-ech\.com$/;
const root=h=>h.split('.').slice(-2).join('.'),short=h=>h.replace(/^(?:[0-9a-f]{8,}|r+\d+---sn-[\w-]+)\./,'');
export function company(app,name,to,leads={}){if(!name||PLAIN.test(name)){const n=to?network(to):'',s=n&&service(n),from='Known from the address range only';if(n==='Anthropic'&&OWNERS[app]?.test('anthropic.com'))return{who:'The supplier',kind:'supplier',via:'',note:from};if(s)return{who:s[0],does:s[1],behind:false,kind:s[4]==='watch'?'watch':'other',via:'',note:`${s[0]} ${s[1]}. ${from}`};return{who:n||'Not known',kind:'unknown',via:'',note:n?from:'No name was found for this address'}}
 const chain=leads[name]||[],hit=(KNOWN[name]?.leads?service(KNOWN[name].service):null)||byHost(name)||chain.map(byHost).find(Boolean),mine=OWNERS[app]?.test(name);
 if(hit)return{who:hit[0],does:hit[1],behind:!!mine,kind:hit[4]==='watch'?'watch':'other',via:mine?chain.find(c=>byHost(c))||KNOWN[name]?.leads||'':'',note:`${hit[0]} ${hit[1]}${mine?'. The address carries the supplier’s name':''}`};
 if(mine)return{who:'The supplier',kind:'supplier',via:'',note:''};if(GOOGLE.test(name))return{who:'Google',kind:'other',via:'',note:'Services of the built-in browser'};if(GITHUB.test(name))return{who:'GitHub',kind:'other',via:'',note:''};
 return{who:root(name),kind:'named',via:'',note:''}}
const ORDER={watch:0,named:1,unknown:2,other:3,supplier:4};
export function traffic(x,open=false){if(!Array.isArray(x?.flows)||!x.measured)return null;const rows=new Map,num=v=>Number.isFinite(v)&&v>0?v:0;let apart=0;
 for(const f of x.flows){if(f.place!=='internet'||f.port===53)continue;const all=[...new Set((f.names||[]).map(short))],name=(f.names||[])[0]||'',several=!f.sure&&all.length>1?all.slice(0,3).join(' or '):'',c=company(x.app,name,f.to,x.leads);
  // a public report names only the supplier and companies that are well known, never the reader’s own servers
  if(open&&(f.port===22||c.kind==='named'||(c.kind==='unknown'&&c.who==='Not known'))){if(f.sent||f.received)apart++;continue}
  const k=(several||short(name)||c.who+f.to)+c.who,o=rows.get(k)||{address:several||short(name)||(open?'Address without a name':f.to),...c,sent:0,received:0,times:0,first:f.first,counted:0,uncounted:0};
  o.sent+=num(f.sent);o.received+=num(f.received);o.times+=num(f.times);o.first=Math.min(o.first,f.first);if(f.counted===false)o.uncounted++;else o.counted++;rows.set(k,o)}
 const all=[...rows.values()].sort((a,b)=>ORDER[a.kind]-ORDER[b.kind]||b.sent-a.sent),used=all.filter(r=>r.sent||r.received),by=new Map;
 for(const r of used){const o=by.get(r.who)||{who:r.who,kind:r.kind,does:r.does||'',behind:false,sent:0,received:0,addresses:0};o.sent+=r.sent;o.received+=r.received;o.addresses++;o.behind||=!!r.behind;by.set(r.who,o)}
 const sum=(a,k)=>a.reduce((n,r)=>n+r[k],0);
 return{rows:used,silent:all.length-used.length,apart,companies:[...by.values()].sort((a,b)=>b.sent-a.sent),sent:sum(used,'sent'),received:sum(used,'received'),quick:used.some(r=>r.uncounted),both:x.measured==='both'}}
export const got=r=>!r.counted?'Not measured':r.uncounted?`${amount(r.received)} or more`:amount(r.received);
// one unit style everywhere, so that amounts can be compared at a glance
export const amount=b=>b<1000?`${b} bytes`:b<1e6?`${(b/1e3).toFixed(b<1e4?1:0)} KB`:b<1e9?`${(b/1e6).toFixed(1)} MB`:`${(b/1e9).toFixed(1)} GB`;
