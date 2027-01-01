// Finds outside companies that receive data under an address of the app's own supplier.
import {byHost,HOSTING,KNOWN,service} from './knowledge/outside.js';
const root=h=>h.split('.').slice(-2).join('.');
// follows an address to the company that answers it. Only the name of the address is sent, to the usual name service.
export async function few(list,n,work){let i=0;await Promise.all(Array.from({length:Math.min(n,list.length)},async()=>{while(i<list.length)await work(list[i++])}))}
export async function follow(hosts,ask){
 if(!ask){const{Resolver}=await import('node:dns/promises'),r=new Resolver({timeout:5000,tries:2});ask=h=>r.resolveCname(h)}
 const out={asked:hosts.length,answered:0,leads:{},why:''};let silent=0;
 // a few at a time, because many home routers drop questions that come all at once
 await few(hosts,8,async h=>{if(!out.answered&&silent>=16)return;let at=h;
  for(let n=0;n<6;n++){let next;try{next=(await ask(at))?.[0];if(n===0)out.answered++}catch(e){if(n===0&&e.code==='ENODATA')out.answered++;else if(n===0){silent++;out.why||=String(e.code||e.message)}break}if(!next||next===at)break;at=next.toLowerCase().replace(/\.$/,'');out.leads[h]=[...(out.leads[h]||[]),at];}});
 return out}
export function outside(settings,own,dns){const rows=new Map,put=(address,x)=>{const o=rows.get(address);if(!o||x.sure>o.sure)rows.set(address,{...o,address,...x})};
 for(const s of settings)put(s.address,{service:s.service,setting:s.setting,path:s.path,sure:s.under?1:0,leads:''});
 for(const[h,chain]of Object.entries(dns?.leads||{})){const hit=chain.map(c=>[c,byHost(c)]).find(x=>x[1]);
  if(hit)put(h,{service:hit[1][0],leads:hit[0],sure:hit[1][4]==='watch'?3:0,proof:'asked'});
  else{const far=chain.find(c=>root(c)!==root(h)&&!HOSTING.test(c));if(far&&!rows.has(h))put(h,{service:'',leads:far,sure:0,proof:'asked'})}}
 for(const h of own)if(KNOWN[h]?.leads&&!(rows.get(h)?.sure===3))put(h,{service:KNOWN[h].service,leads:KNOWN[h].leads,sure:2,proof:'reported'});
 return[...rows.values()].map(x=>({...x,what:service(x.service)?.[1]||'',note:KNOWN[x.address]?.note||'',source:KNOWN[x.address]?.source||null})).sort((a,b)=>b.sure-a.sure||(a.address<b.address?-1:1))}
