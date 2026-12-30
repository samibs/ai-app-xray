// Looks for what Umber Finch leaves behind on this computer. It reads file names and dates in Claude's
// data folder, and in the log files only the lines that carry the check's own name. Nothing else is kept.
import {createReadStream} from 'node:fs';
import {readdir,stat} from 'node:fs/promises';
import {createInterface} from 'node:readline';
import os from 'node:os';
import path from 'node:path';

export const dataFolder=()=>process.platform==='darwin'?path.join(os.homedir(),'Library/Application Support/Claude'):process.platform==='win32'?path.join(process.env.APPDATA||path.join(os.homedir(),'AppData/Roaming'),'Claude'):path.join(process.env.XDG_CONFIG_HOME||path.join(os.homedir(),'.config'),'Claude');

const MEANING={'umber-finch.json':'It was started for your account and asked Anthropic’s servers for permission.','umber-finch-2.json':'On a Mac, it was also unlocked.','umber-finch-3.json':'Anthropic’s servers accepted a report from this computer.'};

export async function umberTraces(dir=dataFolder()){
 let names;try{names=await readdir(dir)}catch{return{looked:false,dir,files:[],lines:[],verdict:'Claude’s data folder was not found or could not be opened, so this could not be checked.'}}
 const files=[];
 for(const n of names.filter(n=>/^umber-finch.*\.json$/.test(n)).sort())files.push({name:n,date:(await stat(path.join(dir,n))).mtime.toISOString(),meaning:MEANING[n]||'Left by the check. Its exact meaning is not known.'});
 const lines=[];let logs=[],unread=0;
 const logDir=process.platform==='darwin'?path.join(os.homedir(),'Library/Logs/Claude'):path.join(dir,'logs');
 let hasLogs=true;try{logs=(await readdir(logDir)).filter(n=>/\.log(\.\d+)?$|\.old$/.test(n))}catch{hasLogs=false}
 for(const n of logs)try{for await(const l of createInterface({input:createReadStream(path.join(logDir,n)),crlfDelay:Infinity}))if(l.includes('[umber-finch]')&&lines.length<200)lines.push({file:n,text:l.slice(0,300)})}catch{unread++}
 const has=n=>files.some(f=>f.name===n),forked=lines.some(l=>l.text.includes('worker forked'));
 const verdict=has('umber-finch-3.json')?'It ran, and Anthropic’s servers accepted a report from this computer.'
  :has('umber-finch-2.json')||forked?'It was started and unlocked on this computer. No sign that a report was accepted.'
  :files.length||lines.length?'It was started for your account. No sign that it was unlocked or that a report was accepted.'
  :'No trace was found. That makes a run unlikely but does not rule it out, because logs are replaced over time and the servers do not always ask for these files.';
 return{looked:true,dir,files,lines,hasLogs,logs:logs.length,unread,verdict}}
