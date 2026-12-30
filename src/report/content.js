// Gathers everything a report says, once, so the PDF and the workbook can never disagree.
import {CASES,CONDUCT} from '../knowledge/cases.js';
import {LV,T} from '../knowledge/texts.js';
import {appOf,cards,headline,label,own,rules,size,ST,SWG,swClue,swIn,when} from '../rules.js';

const HONEST={conf:'Confirmed',rep:'Reported',over:'Goes too far',open:'Not proven',ctx:'Needed for fairness'};
export function content(r,change){
 const app=appOf(r),findings=[
  ...own(r).filter(x=>x.hit).map(({c,hit})=>({level:c[1],title:c[4],text:c[5],reason:'',files:hit.files,ev:hit.ev,own:true})),
  ...cards(r).map(f=>({level:f.level,title:T[f.id][0],text:T[f.id][1],reason:(f.id==='known'?'What has been said since: ':'Possible ordinary reason: ')+T[f.id][2],engine:f.engine,files:f.files,ev:f.ev}))
 ].sort((a,b)=>b.level-a.level||!!b.own-!!a.own);
 return{r,app,change,findings,name:label(r),headline:headline(r),date:when(r.id),size:size(r.bytes),version:app.versions[r.pkg?.version]||'',
  rules:rules(r).map(x=>({name:x.name,state:x.st,answer:ST[x.st][0],why:x.links.length?x.links.map(l=>l[1]).join('. ')+'.':x.text})),
  missing:own(r).filter(x=>!x.hit).map(x=>x.c[4]),
  groups:SWG.map(([id,title])=>({title,list:r.sw.filter(x=>swIn(x,id))})),
  named:r.sw.filter(x=>x[1]).length,noclue:r.sw.filter(x=>swIn(x,'none')).length,
  cases:(CASES[r.app]||[]).map(c=>({...c,about:c.rules.map(i=>CONDUCT[i]),claims:c.claims.map(([k,text,source,url])=>({kind:HONEST[k]||k,text,source,url}))}))}}
export const level=l=>LV[l];
export{swClue,size,when};
