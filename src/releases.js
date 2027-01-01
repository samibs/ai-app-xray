// Finds published versions of the apps at their official addresses, downloads them and proves where they come from.
// A downloaded app is only unpacked and read. It is never installed and never started.
import {createHash,createPublicKey,verify} from 'node:crypto';
import {createWriteStream} from 'node:fs';
import {execFile} from 'node:child_process';
import {mkdir,mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {Readable,Transform} from 'node:stream';
import {pipeline} from 'node:stream/promises';
import {promisify} from 'node:util';

const run=promisify(execFile),here=import.meta.dirname||path.dirname(new URL(import.meta.url).pathname);
// key: fingerprint of the supplier's signing key. The Claude key is fetched and compared with this number, which
// Anthropic publishes. OpenAI does not publish its key separately, so a copy is kept here.
export const CHANNELS=[
 {id:'claude-linux',app:'claude',name:'Claude for Linux',kind:'apt',base:'https://downloads.claude.ai/claude-desktop/apt/stable',pack:'claude-desktop',keyUrl:'https://downloads.claude.ai/claude-desktop/key.asc',key:'31DDDE24DDFAB679F42D7BD2BAA929FF1A7ECACE'},
 {id:'claude-mac',app:'claude',name:'Claude for Mac',kind:'squirrel',feed:'https://downloads.claude.ai/releases/darwin/universal/RELEASES.json',from:/^https:\/\/downloads\.claude\.ai\/releases\/darwin\/universal\/(\d+(?:\.\d+)+)\/Claude[._-][0-9a-f]+\.zip$/i,second:'https://raw.githubusercontent.com/Homebrew/homebrew-cask/HEAD/Casks/c/claude.rb'},
 {id:'chatgpt-linux',app:'chatgpt',name:'ChatGPT for Linux',kind:'apt',base:'https://persistent.oaistatic.com/codex-app-prod/linux/deb',pack:'chatgpt',keyFile:'keys/openai-linux.asc',key:'3BFA0E4AE8B8CC16A2D9BA684A3B4A566C4660E4'},
 {id:'chatgpt-mac',app:'chatgpt',name:'ChatGPT for Mac',kind:'sparkle',feed:'https://persistent.oaistatic.com/codex-app-prod/appcast.xml',from:/^https:\/\/persistent\.oaistatic\.com\/codex-app-prod\/ChatGPT-darwin-arm64-(\d+(?:\.\d+)+)\.zip$/i,second:'https://raw.githubusercontent.com/Homebrew/homebrew-cask/HEAD/Casks/c/chatgpt.rb'},
 {id:'claude-code-linux',app:'claudecode',name:'Claude Code for Linux',kind:'npm',base:'https://registry.npmjs.org',pack:'@anthropic-ai/claude-code-linux-x64',starts:true},
 {id:'claude-code-windows',app:'claudecode',name:'Claude Code for Windows',kind:'npm',base:'https://registry.npmjs.org',pack:'@anthropic-ai/claude-code-win32-x64'},
 {id:'codex-linux',app:'codex',name:'Codex command line for Linux',kind:'npm',base:'https://registry.npmjs.org',pack:'@openai/codex',end:'-linux-x64',starts:true},
 {id:'codex-windows',app:'codex',name:'Codex command line for Windows',kind:'npm',base:'https://registry.npmjs.org',pack:'@openai/codex',end:'-win32-x64'}];
// npm signs name, version and fingerprint of every package. Its public key is kept here, so that a changed key is noticed
const NPM_KEY={id:'SHA256:DhQ8wR5APBvFHLF/+Tc+AYvPOdTpcIDqOhxsBHRwC7U',key:'MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAEY6Ya7W++7aUPzvMTrezH6Ycx3c+HOKYCcNGybJZSCJq/fd7Qa8uuAKtdIkUQtQiEKERhAmE5lMMJhP8OkDOa2g=='};

export const order=(a,b)=>{const x=a.split('.').map(Number),y=b.split('.').map(Number);for(let i=0;i<Math.max(x.length,y.length);i++)if((x[i]||0)!==(y[i]||0))return(x[i]||0)-(y[i]||0);return 0};
const sha=b=>createHash('sha256').update(b).digest('hex'),VERSION=/^\d+(?:\.\d+)+$/;
async function get(url){for(let n=1;;n++)try{const r=await fetch(url,{signal:AbortSignal.timeout(60000)});if(!r.ok)throw Error(`${url} answered ${r.status}`);return Buffer.from(await r.arrayBuffer())}catch(e){if(n>2)throw Error(`Could not read ${url}: ${e.cause?.code||e.message}`);await new Promise(d=>setTimeout(d,2000*n))}}

// checks the supplier's signature with a fresh key ring, and returns the text that was signed
// The list comes in two forms: signed in one piece (InRelease), or as a text with a separate signature (Release and Release.gpg).
async function signed(c){const at=c.base+'/dists/stable/',dir=await mkdtemp(path.join(os.tmpdir(),'xray-key-')),f=n=>path.join(dir,n),why=[];
 const gpg=async(...a)=>{try{return{out:(await run('gpg',['--homedir',dir,'--batch','--no-tty',...a])).stdout,said:''}}catch(e){if(e.code==='ENOENT')throw Error('This needs the program gpg.');return{out:e.stdout||'',said:(e.stderr||'').trim()}}};
 // gpg also complains when one of several signatures cannot be checked. What counts is the one by the expected key.
 const good=(r,name,size)=>{const l=r.out.split('\n').filter(x=>x.startsWith('[GNUPG:] ')).map(x=>x.slice(9).trim().split(' '));if(l.some(x=>x[0]==='VALIDSIG'&&x.at(-1)===c.key))return true;
  why.push(`${name} (${size} bytes): ${l.some(x=>x[0]==='VALIDSIG')?'signed with another key than expected':l.some(x=>x[0]==='BADSIG')?'does not match its signature':'no signature that can be checked'}${l.length?' ['+[...new Set(l.map(x=>x[0]))].join(' ')+']':''}`);return false};
 try{await writeFile(f('key'),c.keyFile?await readFile(path.join(here,c.keyFile)):await get(c.keyUrl));await gpg('--import',f('key'));
  try{const one=await get(at+'InRelease');await writeFile(f('one'),one);if(good(await gpg('--status-fd','1','--output',f('body'),'--decrypt',f('one')),'InRelease',one.length))return await readFile(f('body'),'utf8')}catch(e){if(/needs the program/.test(e.message))throw e;why.push(e.message)}
  try{const[text,sig]=[await get(at+'Release'),await get(at+'Release.gpg')];await writeFile(f('text'),text);await writeFile(f('sig'),sig);if(good(await gpg('--status-fd','1','--verify',f('sig'),f('text')),'Release',text.length))return text.toString('utf8')}catch(e){if(/needs the program/.test(e.message))throw e;why.push(e.message)}
  throw Error(`The list of versions of ${c.name} could not be confirmed as the supplier’s own. Nothing was downloaded. ${why.join('. ')}.`)}finally{await rm(dir,{recursive:true,force:true})}}

async function apt(c){const body=await signed(c),at='main/binary-amd64/Packages',want=(new RegExp('^ ([0-9a-f]{64}) +\\d+ +'+at+'$','m').exec(body.slice(body.search(/^SHA256:/m)))||[])[1];
 if(!want)throw Error(`The signed list of ${c.name} does not mention its packages.`);const list=await get(c.base+'/dists/stable/'+at);if(sha(list)!==want)throw Error(`The package list of ${c.name} does not match its signature. Nothing was downloaded.`);
 return list.toString('utf8').split(/\n\n+/).map(s=>Object.fromEntries([...s.matchAll(/^([\w-]+): (.*)$/gm)].map(m=>[m[1],m[2].trim()]))).filter(p=>p.Package===c.pack&&VERSION.test(p.Version||'')&&/^[0-9a-f]{64}$/.test(p.SHA256||'')&&p.Filename&&!p.Filename.includes('..')).map(p=>({version:p.Version,url:c.base+'/'+p.Filename,sha256:p.SHA256,size:+p.Size||0,proof:'signed'}))}
const official=(c,urls)=>urls.map(u=>[u,c.from.exec(u)?.[1]]).filter(x=>x[1]).map(([url,version])=>({version,url,sha256:'',size:0,proof:'address'}));
const squirrel=async c=>official(c,(JSON.parse((await get(c.feed)).toString('utf8')).releases||[]).map(r=>r?.updateTo?.url||''));
const sparkle=async c=>official(c,[...(await get(c.feed)).toString('utf8').matchAll(/<enclosure\b[^>]*?\burl="([^"]+)"/g)].map(m=>m[1]));

// the public store for command line programs. Only finished versions count, not previews
async function npm(c){const{id:want,key:own}=c.npmKey||NPM_KEY; const key=createPublicKey({key:Buffer.from(own,'base64'),format:'der',type:'spki'}),all=JSON.parse((await get(c.base+'/'+c.pack.replace('/','%2f'))).toString('utf8')),end=c.end||'';
 return Object.entries(all.versions||{}).filter(([v])=>v.endsWith(end)&&/^\d+\.\d+\.\d+$/.test(v.slice(0,v.length-end.length))).filter(([v,p])=>p.name===c.pack&&p.dist?.tarball?.startsWith(c.base+'/'+c.pack+'/-/')&&/^sha512-/.test(p.dist.integrity||'')&&(p.dist.signatures||[]).some(s=>s.keyid===want&&verify('sha256',Buffer.from(`${c.pack}@${v}:${p.dist.integrity}`),key,Buffer.from(s.sig,'base64')))).map(([v,p])=>({version:v.slice(0,v.length-end.length),url:p.dist.tarball,sha256:'',integrity:p.dist.integrity,size:0,proof:'npm'}))}

// every version that is offered now, oldest first
export async function versions(c){const list=await({apt,squirrel,sparkle,npm})[c.kind](c),one=new Map(list.map(v=>[v.version,v]));if(!one.size)throw Error(`No version of ${c.name} was found at its official address. The address may have changed.`);return[...one.values()].sort((a,b)=>order(a.version,b.version))}

// others publish the fingerprint of the file they received. A difference would mean that not everyone gets the same file.
export async function secondOpinion(c,v,got){if(!c.second)return'';try{const t=(await get(c.second)).toString('utf8');if(/^\s*version "([\d.]+)/m.exec(t)?.[1]!==v.version)return'';return/sha256\s+(?:arm:\s*)?"([0-9a-f]{64})"/.exec(t)?.[1]===got?'same':'different'}catch{return''}}

export async function download(c,v,dir){const file=path.join(dir,c.kind==='apt'?'app.deb':c.kind==='npm'?'app.tgz':'app.zip'),h=createHash('sha256'),h5=createHash('sha512');let size=0;
 const r=await fetch(v.url,{signal:AbortSignal.timeout(20*60000)});if(!r.ok)throw Error(`${v.url} answered ${r.status}`);
 await pipeline(Readable.fromWeb(r.body),new Transform({transform(b,_,next){size+=b.length;if(size>2e9)return next(Error('The download is larger than 2 GB.'));h.update(b);h5.update(b);next(null,b)}}),createWriteStream(file));
 const got=h.digest('hex');if((v.sha256&&got!==v.sha256)||(v.integrity&&'sha512-'+h5.digest('base64')!==v.integrity))throw Error(`The download of ${c.name} ${v.version} is not the file that the supplier signed. It was not examined.`);
 return{file,sha256:got,size}}

// a Linux package is unpacked together with the scripts that would run during an installation. A Mac package is read as it is.
export async function open(c,file,dir){if(c.kind==='npm'){const to=path.join(dir,c.pack.split('/')[1]);await mkdir(to);try{await run('tar',['-xzf',file,'-C',to,'--no-same-owner','--strip-components=1'],{maxBuffer:1e8})}catch(e){throw Error(`The package of ${c.name} could not be unpacked: ${e.message.split('\n')[1]||e.message}`)}return to}
 if(c.kind!=='apt')return file;const to=path.join(dir,c.pack);try{await run('dpkg-deb',['--raw-extract',file,to],{maxBuffer:1e8})}catch(e){throw Error(e.code==='ENOENT'?'This needs the program dpkg-deb. On Arch it is in the package dpkg.':`The package of ${c.name} could not be unpacked: ${e.message.split('\n')[1]||e.message}`)}return to}
