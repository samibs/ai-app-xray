// Looks for what other reported functions leave on this computer. Only their own entries are read.
import {readdir,stat} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {folders} from './cache.js';
import {stored} from './local-storage.js';

const day=t=>new Date(t).toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'});
async function summit(dirs){const s=await stored(dirs,['cai_glistening_summit.next','cai_glistening_summit.last']),next=s.found['cai_glistening_summit.next'],last=Number(s.found['cai_glistening_summit.last']),plan=Number(next?.split(' ')[1]);
 return{name:'Second device check (Glistening Summit)',looked:s.looked,hit:!!(next||last),
  text:!s.looked?'The app’s storage was not found, so this could not be checked.':last?'It ran on this computer and prepared to send an answer to Anthropic. The storage does not show whether Anthropic received it.':next?'It started on this computer. It writes this entry just before it asks Anthropic’s server whether to continue. This does not show whether a report was sent.':'No trace was found in the app’s storage. That makes a run unlikely but does not rule it out, because entries can be removed.'+(s.unread?' Part of the storage could not be read.':''),
  detail:last?`The answer was prepared on ${day(last)}.`:plan>0?`Its next run was set for ${day(plan)}, at most seven days after the last one.${plan<Date.now()-864e5?' That day has passed and no later run was planned, so it does not seem to have run again since then.':''}`:''}}
async function diffs(home){const d=path.join(process.env.CODEX_HOME||path.join(home,'.codex'),'turn-diff-snapshots');let looked=true,n=0,first=Infinity,last=0;try{await stat(path.dirname(d))}catch{looked=false}
 for(const s of['checkpoints','captures'])try{for(const x of await readdir(path.join(d,s))){const m=/-(\d{13})-/.exec(x);if(!m)continue;n++;first=Math.min(first,+m[1]);last=Math.max(last,+m[1])}}catch{}
 return{name:'Copies of changed files (ChatGPT)',looked,hit:n>0,text:!looked?'The folder .codex was not found, so this could not be checked.':n?'ChatGPT keeps copies of changed files on this computer. This does not show whether they were sent.':'No stored copies of changed files were found.',detail:n?`${n} ${n===1?'copy':'copies'}, ${day(first)===day(last)?'on '+day(last):`from ${day(first)} to ${day(last)}`}, in .codex/turn-diff-snapshots.`:''}}
export const footprints=async(app,{dirs=folders(app),home=os.homedir()}={})=>app==='claude'?[await summit(dirs)]:app==='chatgpt'?[await diffs(home)]:[];
