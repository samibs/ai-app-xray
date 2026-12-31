// Looks for the AI apps in the places where they are normally installed.
import {existsSync,readdirSync,statSync} from 'node:fs';
import os from 'node:os';
import path from 'node:path';

// the program that starts each app, used for recordings
const START={claude:['claude-desktop','Claude','claude'],chatgpt:['ChatGPT','chatgpt']};
const PLACES={
 linux:h=>({claude:['/usr/lib/claude-desktop','/opt/claude-desktop','/opt/Claude'],chatgpt:['/usr/lib/chatgpt','/opt/chatgpt','/opt/ChatGPT']}),
 darwin:h=>({claude:['/Applications/Claude.app',h+'/Applications/Claude.app'],chatgpt:['/Applications/ChatGPT.app','/Applications/Codex.app',h+'/Applications/ChatGPT.app']}),
 win32:h=>{const l=process.env.LOCALAPPDATA||path.join(h,'AppData','Local');return{claude:[...newest(path.join(l,'AnthropicClaude')),path.join(l,'Programs','Claude')],chatgpt:[path.join(l,'Programs','ChatGPT')]}}};

function newest(dir){try{return readdirSync(dir).filter(n=>/^app-\d/.test(n)).sort((a,b)=>b.localeCompare(a,undefined,{numeric:true})).slice(0,1).map(n=>path.join(dir,n))}catch{return[]}}

export function findIn(id,dirs){const file=f=>{try{return statSync(f).isFile()}catch{return false}},d=dirs.find(d=>START[id].some(n=>file(path.join(d,n))));return d?{id,path:d,bin:START[id].map(n=>path.join(d,n)).find(file)}:null}
export function findApps(){
 const get=PLACES[process.platform];if(!get)return[];
 return Object.entries(get(os.homedir())).flatMap(([id,dirs])=>{const d=dirs.find(existsSync);if(!d)return[];const b=START[id].map(n=>path.join(d,n)).find(f=>{try{return statSync(f).isFile()}catch{return false}});return[{id,path:d,bin:b||null}]})}
