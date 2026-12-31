// Lists the named parts of an application (background services, tasks, stores, commands between page and program,
// server requests) and follows each one to what it can do. It needs no knowledge of any earlier case:
// a part stands out because its name says nothing, a remote switch controls it, and of what its code reaches.
import {COMMON} from '../knowledge/common.js';
import {WORDS} from '../knowledge/words.js';
export const split=s=>(s.replace(/\$\{[^}]*\}/g,' ').match(/[A-Z]?[a-z]+|[A-Z]+(?![a-z])/g)||[]).map(x=>x.toLowerCase()).filter(x=>x.length>1);
const stem=w=>w.length>4?w.replace(/(?:ies)$/,'y').replace(/(?:ing|ed|es|s)$/,''):w,ROOTS=new Set([...WORDS].map(stem)),usual=w=>WORDS.has(w)||ROOTS.has(stem(w));
// what a stretch of code can reach
export const REACH=[
 ['identify',3,/\/etc\/machine-id|machine-?id\b|MachineGuid|IOPlatform|getGPUInfo\(|serialNumber|SerialNumber|Win32_(?:BIOS|BaseBoard|ComputerSystemProduct)|getMediaDrmUniqueId/],
 ['details',1,/\.cpus\(\)|\.hostname\(\)|networkInterfaces\(|["'`][\w-]*device-id["'`]/],
 ['watch',3,/desktopCapturer|clipboard\.read|getCursorScreenPoint|getSystemIdleTime|GetAsyncKeyState|SetWindowsHook|EventTap/],
 ['send',2,/\bnet\.fetch\(|(?<![\w$.])fetch\(|\bnet\.request\(|https?\.request\(|method:\s*["'`]POST["'`]/],
 ['debugger',2,/["'`]node:inspector["'`]|isDebuggerPresent|CheckRemoteDebugger/],
 ['encrypt',1,/createCipher|createDecipher|createECDH|subtle\.(?:en|de)crypt|safeStorage\.(?:en|de)crypt/],
 ['program',1,/["'`](?:node:)?child_process["'`]|\bexecFile\w*\(|\.spawn\(/],
 ['files',1,/\.readFile(?:Sync)?\(|\.readdir(?:Sync)?\(|createReadStream\(/],
 ['wasm',1,/WebAssembly\.(?:instantiate|compile|Module)/]];
const NAME=String.raw`([a-z][a-z0-9]*(?:[-_][a-z0-9]+){1,6})`,PLACES=[
 ['service',new RegExp(String.raw`\bserviceName:\s*["'\x60]([^"'\x60]{4,60})["'\x60]|\bname:\s*["'\x60]${NAME}["'\x60]\s*,\s*(?:serviceName|qos|rpcTimeoutMs)`,'g')],
 ['store',new RegExp(String.raw`\bname:\s*["'\x60]${NAME}["'\x60]\s*,\s*(?:configFileMode|cwd|defaults|schema|encryptionKey|fileExtension)\b`,'g')],
 ['task',new RegExp(String.raw`(?<![\w$.])[\w$]{1,24}\(\s*["'\x60]${NAME}["'\x60]\s*,\s*\(?\s*(?:async\s*)?(?:\(\s*\)|function|[\w$]+\s*=>)`,'g')],
 ['door',/\$eipc_message\$_[\w-]+_\$_([\w.]+)_\$_/g],
 ['door',/\b(?:ipcMain|ipcRenderer)\.(?:handle|handleOnce|on|once|invoke|send|sendSync)\(\s*["'`]([^"'`$]{4,100})["'`]/g],
 ['door',/\bexposeInMainWorld\(\s*["'`]([\w.]{4,60})["'`]/g],
 ['log',new RegExp(String.raw`["'\x60]\[${NAME}\] ([^"'\x60\\]{8,220})`,'g')],
 ['request',/["'`](?:\$\{[^}`]{1,60}\})?(\/?(?:api|v\d|backend-api|wham|internal)\/(?:[^"'`\s\\]|\$\{[^}`]*\}){3,160})["'`]/g],
 ['native',/\b(?:native|addon|binding|[\w$]{1,3})\.([a-z]{3,}(?:[A-Z][a-z]{2,}){2,4})\(/g]];
const tidy=(kind,s)=>kind==='request'?'/'+s.replace(/^\//,'').replace(/\$\{[^}]*\}/g,'…').replace(/\$\{.*$/,'…').replace(/[?#].*$/,'').replace(/\/$/,''):kind==='door'?s.replace(/^.*[.:](?=[\w-]+$)/,''):s.replace(/[-_]\d+$/,'');
const LIMIT=6000,SMALL=120000,OWN=20000;
export function makeParts(){
 const single=new Map,parts=new Map,code=new Map,screen=new Set,pairs=new Set,own=new Set;
 const reach=t=>REACH.filter(x=>x[2].test(t)).map(x=>x[0]);
 // identity and sending count together only when the same piece of code does both
 const take=(p,a)=>{for(const x of a)p.reach.add(x);if(a.includes('identify')&&a.includes('send'))p.both=1};
 return{
  // words and neighbouring words that the user can read on the screen
  read(s){const w=split(s).map(stem);w.forEach((x,i)=>{screen.add(x);if(i&&pairs.size<4e5)pairs.add(w[i-1]+' '+x)})},
  look(path,t,whole){
   if(/node_modules\//.test(path))return;
   if(!own.has(path)){if(!/(?:require\(|from\s*|import\s*)["'`](?:node:|electron\b|child_process|fs["'`])/.test(t))return;own.add(path)}
   const base=path.split('/').pop();if(whole&&t.length<SMALL)code.set(base,[reach(t),t.length]);
   // one unusual word that returns in many names can be a code name too
   for(const m of t.matchAll(/["'`.\/]([a-z][a-z0-9]*(?:[-_:][a-z0-9]+){1,6}|[a-z]+(?:[A-Z][a-z0-9]+){1,6})\b/g))for(const w of split(m[1]))if(w.length>4&&!usual(w)&&!COMMON.has(stem(w))){let e=single.get(w);if(!e){if(single.size>2e4)continue;single.set(w,e={names:new Set,path})}if(e.names.size<60)e.names.add(m[1])}
   for(const[kind,re]of PLACES)for(const m of t.matchAll(re)){
    const raw=m[1]||m[2];if(!raw)continue;let n=tidy(kind,raw);if(kind==='service')n=raw.includes(' ')?raw.split(' ').slice(-2).join('-').toLowerCase():n;
    if(kind==='native'&&split(n).filter(w=>!usual(w)).length<2)continue;
    let p=parts.get(n);if(!p){if(parts.size>=LIMIT)continue;parts.set(n,p={n,kinds:new Set,files:new Set,loads:new Set,reach:new Set,sw:new Set,cmds:new Set,log:[],ev:[]})}
    p.kinds.add(kind);
    if(kind==='log'){if(p.log.length<12&&!p.log.includes(m[2]))p.log.push(m[2].trim())}
    if(kind==='door'){const c=new RegExp(n+'_\\$_(\\w+)','i').exec(t.slice(m.index,m.index+m[0].length+90));if(c&&!/_$/.test(c[1])&&c[1].toLowerCase()!==n.toLowerCase()&&p.cmds.size<24)p.cmds.add(c[1]);else if(c)p.joined=1}
    if(p.files.size>=12&&!p.files.has(base))continue;p.files.add(base);
    if(p.ev.length<4&&!p.ev.some(e=>e.path===path))p.ev.push({path,text:t.slice(Math.max(0,m.index-70),m.index+m[0].length+110)});
    // the first file loaded right after the name is the part’s own; later ones belong to its neighbours
    const x=/(?:require|import)\(\s*["'`][^"'`]*?([^\/"'`]+\.[cm]?js)["'`]\s*\)/.exec(t.slice(m.index,m.index+m[0].length+300));if(x)p.loads.add(x[1]);
    // a switch belongs to the part when it stands just before it, or in the same small file
    const just=t.length<8000?t:t.slice(Math.max(0,m.index-90),m.index+m[0].length+40);
    for(const x of just.matchAll(/[\w$]{1,24}\(\s*["'`]([1-9]\d{6,9})["'`]\s*[,)]/g))p.sw.add(x[1]);
    if(t.length>=OWN&&kind!=='door')take(p,reach(t.slice(Math.max(0,m.index-300),m.index+900)))}
   // names given to commands of a door, when they are joined at run time
   for(const m of t.matchAll(/\+\s*["'`](\w{4,40})_\$_(\w{2,40})["'`]/g)){const k=m[1][0].toLowerCase()+m[1].slice(1),p=parts.get(k)||parts.get(m[1]);if(p&&p.cmds.size<24)p.cmds.add(m[2])}},
  finish(names,switches=[]){
   const odd=x=>x.length>3&&!usual(x)&&!screen.has(stem(x)),reachOf=p=>{for(const f of p.files)if(code.get(f)?.[1]<OWN)take(p,code.get(f)[0]);for(const f of p.loads)if(code.has(f))take(p,code.get(f)[0]);return p.reach};
   // two neighbouring words that appear neither on the screens nor in the usual vocabulary: a cover name
   const cover=(p,w)=>{const a=[];for(let i=1;i<w.length;i++)if(odd(w[i-1])&&odd(w[i]))a.push(w[i-1]+' '+w[i]);if(!a.length&&(p.cmds.size||p.joined)&&p.kinds.has('door')&&w.length===2&&(odd(w[0])||odd(w[1])))a.push(w.join(' '));return a};
   const group=new Map,plain=[];
   const times={},found=[];for(const p of parts.values()){const c=cover(p,split(p.n));if(c.length){found.push([p,c]);for(const k of c)times[k]=(times[k]||0)+1}else plain.push(p)}
   for(const[p,c]of found){const k=c.sort((a,b)=>times[b]-times[a])[0];if(!group.has(k))group.set(k,[]);group.get(k).push(p)}
   const list=[],make=(n,ps,at)=>{const m={kinds:new Set,reach:new Set,sw:new Set,cmds:new Set,log:new Set,ev:[],files:new Set},key=split(n).map(x=>x[0].toUpperCase()+x.slice(1)).join('');
     for(const p of ps){for(const k of['kinds','sw','cmds','log','files'])for(const x of p[k])m[k].add(x);for(const x of reachOf(p))m.reach.add(x);m.ev.push(...p.ev);if(p.kinds.has('native')){const c=p.n.replace(new RegExp(key,'i'),'');if(c)m.cmds.add(c[0].toLowerCase()+c.slice(1))}}
     // what the commands are called is a clue too
     const byName=!m.reach.has('watch')&&[...m.cmds].some(c=>/^(?:pressed|setKeys?)$|Keys$|Taps|Keyboard|Mouse|Selection|Clipboard|[rR]eadWindow|ActiveWindow|ScreenReader|Screenshot/.test(c));if(byName)m.reach.add('watch');
     const r=REACH.filter(x=>m.reach.has(x[0])),power=r.reduce((n,x)=>n+x[1],0);
     // the pattern of a hidden check: a cover name, a remote switch, the computer’s identity, and sending
     if(at==='cover'&&m.sw.size&&ps.some(p=>p.both))at='check';
     list.push({n,at,kinds:[...m.kinds].sort(),reach:r.map(x=>x[0]),byName,sw:[...m.sw].slice(0,4).map(id=>[id,names?.get(id)||'']),cmds:[...m.cmds].sort().slice(0,24),log:[...m.log].filter(x=>/[a-z]{3,} [a-z]{2,} /.test(x)).sort((a,b)=>b.length-a.length).slice(0,3).map(x=>x.replace(/%[a-z]|\$\{[^}]*\}?/g,'…')),ev:m.ev.filter((e,i,a)=>a.findIndex(x=>x.path===e.path&&x.text===e.text)===i).slice(0,4),files:m.files.size,score:power+(m.sw.size?2:0)+(at==='request'?0:3)})};
   // one function name alone can be plain English, so it needs a second mention under the same words
   for(const[k,ps]of group)if(ps.length>1||ps.some(p=>[...p.kinds].some(x=>x!=='native'&&(x!=='request'||p.sw.size))))make(k,ps,'cover');
   for(const p of plain){if(!p.kinds.has('request'))continue;const w=split(p.n),r=reachOf(p);if(p.both&&!w.slice(1).every((x,i)=>pairs.has(stem(w[i])+' '+stem(x))))make(p.n,[p],'request')}
   list.sort((a,b)=>b.score-a.score||(a.n<b.n?-1:1));
   const veiled=switches.filter(n=>{const w=split(n);return w.some((x,i)=>i&&odd(x)&&odd(w[i-1]))});
   const inCover=new Set(list.filter(p=>p.at!=='request').flatMap(p=>p.n.split(' ').map(stem))),words=[...single].filter(([w,e])=>e.names.size>3&&!screen.has(stem(w))&&!inCover.has(stem(w))).sort((a,b)=>b[1].names.size-a[1].names.size).slice(0,300).map(([w,e])=>[w,e.names.size,[...e.names].sort().slice(0,6),e.path]);
   return{total:parts.size,words,screenWords:screen.size,list:list.slice(0,300),veiled,all:[...parts.values()].filter(p=>[...p.kinds].some(k=>k!=='native'&&k!=='log')).map(p=>p.n).sort()}}}}
