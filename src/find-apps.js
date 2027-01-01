// Looks for the AI apps in the places where they are normally installed.
import {existsSync,readdirSync,realpathSync,statSync} from 'node:fs';
import os from 'node:os';
import path from 'node:path';

// the program that starts each app, used for recordings
const START={claude:['claude-desktop','Claude','claude'],chatgpt:['ChatGPT','chatgpt'],claudecode:['claude','claude.exe'],codex:['bin/codex','bin/codex.exe']};
// the two programs for the command line are found the way the command line finds them, and then followed to the real file
export function commands(dirs=(process.env.PATH||'').split(path.delimiter)){const out=[];
 for(const[id,n]of[['claudecode','claude'],['codex','codex']]){const ends=process.platform==='win32'?['.exe','.cmd','']:[''];let hit='';for(const d of dirs.filter(Boolean)){for(const e of ends){const f=path.join(d,n+e);try{if(statSync(f).isFile()){hit=realpathSync(f);break}}catch{}}if(hit)break}
  if(!hit)continue;const big=f=>{try{return statSync(f).size>2e7}catch{return false}};
  if(big(hit)){const up=path.dirname(hit);out.push({id,terminal:true,path:id==='codex'&&/[\\/]bin$/.test(up)&&existsSync(path.join(up,'../codex-package.json'))?path.dirname(up):hit,bin:hit});continue}
  // installed with npm: a small script that starts a package beside it
  let top=path.dirname(hit);for(let i=0;i<4&&!existsSync(path.join(top,'package.json'));i++)top=path.dirname(top);const real=below(top,id==='codex'?/^codex(?:\.exe)?$/:/^claude(?:\.exe)?$/).find(big)||below(path.dirname(top),id==='codex'?/^codex(?:\.exe)?$/:/^claude(?:\.exe)?$/).find(big);if(real)out.push({id,terminal:true,path:path.dirname(real),bin:real})}
 return out}
function below(dir,name,deep=7){let out=[];try{for(const e of readdirSync(dir,{withFileTypes:true})){const f=path.join(dir,e.name);if(e.isFile()&&name.test(e.name))out.push(f);else if(e.isDirectory()&&deep&&/^(?:node_modules|@anthropic-ai|@openai|claude-code.*|codex.*|vendor|bin|.*-(?:linux|windows|apple)-.*)$/.test(e.name))out.push(...below(f,name,deep-1))}}catch{}return out}
const PLACES={
 linux:h=>({claude:['/usr/lib/claude-desktop','/opt/claude-desktop','/opt/Claude'],chatgpt:['/usr/lib/chatgpt','/opt/chatgpt','/opt/ChatGPT']}),
 darwin:h=>({claude:['/Applications/Claude.app',h+'/Applications/Claude.app'],chatgpt:['/Applications/ChatGPT.app','/Applications/Codex.app',h+'/Applications/ChatGPT.app']}),
 win32:h=>{const l=process.env.LOCALAPPDATA||path.join(h,'AppData','Local');return{claude:[...newest(path.join(l,'AnthropicClaude')),path.join(l,'Programs','Claude')],chatgpt:[path.join(l,'Programs','ChatGPT')]}}};

function newest(dir){try{return readdirSync(dir).filter(n=>/^app-\d/.test(n)).sort((a,b)=>b.localeCompare(a,undefined,{numeric:true})).slice(0,1).map(n=>path.join(dir,n))}catch{return[]}}

export function findIn(id,dirs){const file=f=>{try{return statSync(f).isFile()}catch{return false}},d=dirs.find(d=>START[id].some(n=>file(path.join(d,n))));return d?{id,path:d,bin:START[id].map(n=>path.join(d,n)).find(file)}:null}
export function findApps(){
 const get=PLACES[process.platform];if(!get)return commands();
 return[...Object.entries(get(os.homedir())).flatMap(([id,dirs])=>{const d=dirs.find(existsSync);if(!d)return[];const b=START[id].map(n=>path.join(d,n)).find(f=>{try{return statSync(f).isFile()}catch{return false}});return[{id,path:d,bin:b||null}]}),...commands()]}
