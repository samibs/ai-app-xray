// Gathers everything a report says, once, so the PDF and the workbook can never disagree.
import {CASES,CONDUCT} from '../knowledge/cases.js';
import {proof} from '../knowledge/proof.js';
import {LV,T} from '../knowledge/texts.js';
import {appOf,cards,headline,label,own,rules,seenIds,size,RB,ST,SWG,swClue,swIn,when} from '../rules.js';

const HONEST={conf:'Confirmed',rep:'Reported',over:'Goes too far',open:'Not proven',ctx:'Needed for fairness'};
export function content(r,change,rec=null){
 const did=seenIds(rec),sure=(id)=>{const[prove,clear]=proof(id);return{prove,clear,did:did.has(id)?rec.signs.filter(s=>s.proves.includes(id)):[]}};
 const app=appOf(r),findings=[
  ...own(r).filter(x=>x.hit).map(({c,hit})=>({level:c[1],title:c[4],text:c[5],reason:'',files:hit.files,ev:hit.ev,own:true,...sure(r.app+':'+c[0])})),
  ...cards(r).map(f=>({level:f.level,title:T[f.id][0],text:T[f.id][1],reason:(f.id==='known'?'What has been said since: ':'Possible ordinary reason: ')+T[f.id][2],engine:f.engine,files:f.files,ev:f.ev,...sure(f.id)}))
 ].sort((a,b)=>b.level-a.level||b.did.length-a.did.length||!!b.own-!!a.own);
 const answers=rules(r).map((x,i)=>{const ids=x.links.map(([l])=>l.startsWith('c-')?r.app+':'+l.slice(2):l.slice(2)),caught=(rec?.signs||[]).filter(s=>s.proves.some(p=>ids.includes(p)||[...RB[i][1],...RB[i][2]].includes(p))),st=x.st!=='bad'&&caught.length?'did':x.st;return{name:x.name,state:st,answer:ST[st][0],why:(caught.length?'Seen: '+caught.map(s=>s.title[0].toLowerCase()+s.title.slice(1)).join('; ')+'. ':'')+(caught.length&&x.links.length?'Also able to: ':'')+(caught.length&&!x.links.length?'':x.links.length?x.links.map(l=>l[1]).join('. ')+'.':x.text)}});
 const acts=answers.filter(x=>x.state==='did').length,able=answers.filter(x=>x.state==='ask').length,plain=headline(r);
 return{r,app,change,rec,findings,name:label(r),headline:plain.startsWith('No rule looks broken')&&acts?`No rule looks broken. The recording saw it touch ${acts} of them, and ${able} more ${able===1?'needs':'need'} proof`:plain,date:when(r.id),size:size(r.bytes),version:app.versions[r.pkg?.version]||'',
  rules:answers,
  missing:own(r).filter(x=>!x.hit).map(x=>x.c[4]),
  groups:SWG.map(([id,title])=>({title,list:r.sw.filter(x=>swIn(x,id))})),
  named:r.sw.filter(x=>x[1]).length,noclue:r.sw.filter(x=>swIn(x,'none')).length,
  cases:(CASES[r.app]||[]).map(c=>({...c,about:c.rules.map(i=>CONDUCT[i]),claims:c.claims.map(([k,text,source,url])=>({kind:HONEST[k]||k,text,source,url}))}))}}
export const level=l=>LV[l];
export{swClue,size,when};
