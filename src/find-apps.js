// Looks for the AI apps in the places where they are normally installed.
import {existsSync,readdirSync} from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const PLACES={
 linux:h=>({claude:['/usr/lib/claude-desktop','/opt/claude-desktop','/opt/Claude'],chatgpt:['/usr/lib/chatgpt','/opt/chatgpt','/opt/ChatGPT']}),
 darwin:h=>({claude:['/Applications/Claude.app',h+'/Applications/Claude.app'],chatgpt:['/Applications/ChatGPT.app','/Applications/Codex.app',h+'/Applications/ChatGPT.app']}),
 win32:h=>{const l=process.env.LOCALAPPDATA||path.join(h,'AppData','Local');return{claude:[...newest(path.join(l,'AnthropicClaude')),path.join(l,'Programs','Claude')],chatgpt:[path.join(l,'Programs','ChatGPT')]}}};

function newest(dir){try{return readdirSync(dir).filter(n=>/^app-\d/.test(n)).sort((a,b)=>b.localeCompare(a,undefined,{numeric:true})).slice(0,1).map(n=>path.join(dir,n))}catch{return[]}}

export function findApps(){
 const get=PLACES[process.platform];if(!get)return[];
 return Object.entries(get(os.homedir())).flatMap(([id,dirs])=>{const d=dirs.find(existsSync);return d?[{id,path:d}]:[]})}
