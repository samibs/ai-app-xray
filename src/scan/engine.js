// Reads every file, opens archives, and records signs. It only reads. Returns plain data.
import {CHOICE,SAYS} from '../knowledge/purpose.js';
import {makeParts} from './parts.js';
import {fromText,unpack} from './unpack.js';
import {bySetting} from '../knowledge/outside.js';
export function makeEngine(CHECKS,innerCap=400){
 const RULES=[
  ['known',3,/umber-?finch|umberFinchAsk/gi],
  ['hardware',2,/MachineGuid|IOPlatformUUID|IOPlatformSerialNumber|node-machine-id|Tbsi_GetDeviceInfo|PCP_EKPUB|PCP_SRKPUB|\/etc\/machine-id|wmic csproduct|SMBiosData|Win32_ComputerSystemProduct|getMediaDrmUniqueId|device_check_token|GetSystemFirmwareTable|system_profiler SPHardware|HwProfileGuid|SQMClient|DigitalProductId|Win32_(?:BIOS|BaseBoard|DiskDrive)|ro\.serialno/g],
  ['defences',2,/CheckRemoteDebuggerPresent|AntiVirusProduct|(?<!get)SecureBootEnabled|UEFISecureBootEnabled|Win32_EncryptableVolume|VBoxGuest|VBoxService|vmtoolsd|SbieDll|frida-(?:server|agent|gadget)|csrutil status|fdesetup status|SecurityCenter2|WscGetSecurityProviderHealth|IsTamperProtected|Win32_DeviceGuard|MinHook|EasyHook|manage-bde|Get-MpComputerStatus/g],
  ['activity',2,/GetAsyncKeyState|SetWindowsHookEx[AW]?|CGEventTapCreate|CGEventSourceCounterForEventType|GetLastInputInfo|uiohook|iohook|getSystemIdleTime|GetRawInputData/g],
  ['screen',2,/desktopCapturer|CGWindowListCreateImage|SCScreenshotManager|clipboard\.readText\(|GetForegroundWindow|NSWorkspaceDidActivateApplication|active-win\b/g],
  ['network',2,/GetExtendedTcpTable|drivers[\\\/]+etc[\\\/]+hosts|GetAdaptersAddresses|\.networkInterfaces\(\)|\bnetstat -|\blsof -i|GetTcpTable|GetIpNetTable|WlanEnumInterfaces|CWWiFiClient/g],
  ['programs',2,/CurrentVersion\\+Uninstall|CreateToolhelp32Snapshot|NtQuerySystemInformation|(?<![-.\w|])tasklist(?:\.exe)?(?![-\w|:]|"\s*:|",\s*\d)|\bps -?a?ux\b|system_profiler(?! SPHardware)|getInstalledPackages|getInstalledApplications|EnumProcessModules|K32EnumProcesses|EnumServicesStatus|Win32_Process\b/g],
  ['secrets',2,/Chrome[\\\/]+User Data|Login Data\b|cookies\.sqlite|\.ssh[\\\/]+id_|\.aws[\\\/]+credentials/g],
  ['switches',2,/growthbook|launchdarkly|statsig|firebaseremoteconfig|remoteconfig\.googleapis|optimizely|getFeatureFlag|\/api\/desktop\/features/gi],
  ['tracking',2,/\bposthog|mixpanel|api2?\.amplitude\.com|segment\.(?:io|com)\/v1|ingest\.(?:[a-z]+\.)?sentry\.io|datadoghq\.com|google-analytics\.com|googletagmanager|siftscience|appsflyer|adjust\.com|bugsnag|event_logging|play\.googleapis\.com\/log/gi],
  ['staff',2,/\bis_?(?:employee|staff)\b|\bis_?internal_?(?:user|build)\b|\b(?:employee|staff)[_-]only\b|\binternal_only\b|\bdogfood(?:ing)?\b|\b(?:ant|anthropic|openai)[_-](?:only|employee|internal|staff)\b|hidden[_-]?feature|unreleased[_-]?feature|secret[_-]?menu|\bdebug[_-]?menu\b/gi],
  ['persist',2,/Library\/LaunchAgents|LaunchDaemons|setLoginItemSettings|SMAppService|SMLoginItemSetEnabled|CurrentVersion\\+Run\b|\bschtasks\b|systemd\/user|\bsc(?:\.exe)? create\b/g],
  ['reach',2,/NativeMessagingHosts|native-messaging-hosts|ExtensionInstallForcelist|External Extensions[\\\/]/g],
  ['weaken',2,/webSecurity:\s*(?:!1|false)|contextIsolation:\s*(?:!1|false)|nodeIntegration:\s*(?:!0|true)|allowRunningInsecureContent:\s*(?:!0|true)|rejectUnauthorized:\s*(?:!1|false)|NODE_TLS_REJECT_UNAUTHORIZED["'\]]*\s*=\s*["']?0/g],
  ['commands',1,/child_process|CreateProcess[AW]\b|posix_spawnp?\b/g],
  ['off',0,/\b(?:[A-Z][A-Z0-9]*_)*(?:DISABLE|NO|OPT_OUT)_(?:[A-Z0-9]+_)*(?:TELEMETRY|TRACKING|ANALYTICS|NONESSENTIAL_TRAFFIC|ERROR_REPORTING|USAGE_STATISTICS)\b|\bDO_NOT_TRACK\b|\b[A-Z]+(?:_[A-Z]+)*_TELEMETRY_(?:ENABLED|DISABLED|OPTOUT|OPT_OUT)\b/g]
 ];
 const LEVEL={rce:3,door:2,locked:3,unlock:3,misname:3,blob:3,mangled:3,profile:3,wasmx:2,odd:2,section:2,fetchrun:2,credit:2,wasm:1,native:1};for(const r of RULES)LEVEL[r[0]]=r[1];
 const MEDIA=/\.(png|jpe?g|gif|webp|avif|ico|icns|svg|woff2?|ttf|otf|eot|mp[34]|m4a|ogg|opus|wav|webm|mov|pdf|br|zst|gz|xz|7z|lz4|bz2|cab|car|heic|riv|onnx|gguf|safetensors|tflite|jsc)$/i;
 // what a file must start with for its name to be true
 const ftyp=h=>h.slice(4,8)==='ftyp',riff=h=>/^RIFF/.test(h),font=h=>/^(\0\x01\0\0|true|OTTO|ttcf|wOFF|wOF2)/.test(h);
 const TRUE={png:h=>h.startsWith('\x89PNG'),jpg:h=>h.startsWith('\xff\xd8'),jpeg:h=>h.startsWith('\xff\xd8'),gif:h=>/^GIF8/.test(h),webp:riff,wav:riff,ico:h=>/^\0\0[\x01\x02]\0/.test(h),icns:h=>/^icns/.test(h),woff:font,woff2:font,ttf:font,otf:font,eot:h=>h.slice(34,36)==='LP',mp4:ftyp,m4a:ftyp,mov:ftyp,heic:ftyp,avif:ftyp,mp3:h=>/^(ID3|\xff[\xe0-\xff])/.test(h),ogg:h=>/^OggS/.test(h),opus:h=>/^OggS/.test(h),webm:h=>/^\x1aE\xdf\xa3/.test(h),pdf:h=>/^%PDF/.test(h),car:h=>/^BOMStore/.test(h),zst:h=>/^\x28\xb5\x2f\xfd/.test(h),gz:h=>/^\x1f\x8b/.test(h),xz:h=>/^\xfd7zXZ/.test(h),'7z':h=>/^7z\xbc\xaf/.test(h),bz2:h=>/^BZh/.test(h),cab:h=>/^MSCF/.test(h),lz4:h=>/^\x04\x22\x4d\x18/.test(h)};
 for(const t of['js','mjs','cjs','json','css','html','txt','md','map','xml','svg','yml','yaml','ts','plist','strings'])TRUE[t]=()=>false;
 const SEALED=/^(\x89PNG|\xff\xd8|GIF8|RIFF|wOF|OggS|ID3|%PDF|7z\xbc|BZh|PK\x03\x04|\x1f\x8b|\x28\xb5\x2f\xfd|\xfd7zXZ|MSCF|Cr24|BOMStore|\x04\x22\x4d\x18|\x1aE\xdf\xa3|Rar!|xar!|icns)/;
 const PLAIN=/^(\0asm|bplist|SQLite format|dex\n|\x02\0\x0c\0|\x03\0\x08\0|\0\0[\x01\x02]\0|ustar)/;
 const USUAL=/(^|\/)(icudtl\.dat|snapshot_blob\.bin|v8_context_snapshot[^\/]*|resources\.pri|\.ds_store|coderesources)$|\.(pak|asar|nib|car|mo|pyc|class|lib|a|o|pdb|cat|p7x|p7s|der|cer|crt|traineddata|onnx|gguf|safetensors|tflite|ggml|tiktoken|icc|lottie|riv|dll|exe|so|dylib|node|wasm|scpt|storyboardc|metallib|lproj|cur|br|jsc|ttf|otf|eot|arrow|sqlite|db)$/i;
 const KNOWNWASM=/tree.?sitter|tiktoken|yoga|resvg|onig|sqlite|sql-wasm|lz4|llhttp|undici|onnx|ort-|sharp|canvaskit|mermaid|graphviz|ffmpeg|esbuild|swc|rollup|pdfium|openjpeg|jbig2|quickjs|qcms|argon2|blake|xxhash|hash-wasm|brotli|zstd|shiki|rapier|webp|avif|squoosh|loro|automerge|lexer|source-map|mappings|libsodium|tokenizer|draco|basis|hunspell|typst|photon|bash|sherpa|vad|rnnoise/i;
 // evenness: truly encrypted bytes use all 256 values equally, compressed or normal data do not
 const chi=u=>{const h=new Float64Array(256);for(let i=0;i<u.length;i++)h[u[i]]++;const e=u.length/256;let c=0;for(const x of h)c+=(x-e)**2/e;return c};
 const BL=32768,even=u=>{const a=[];for(let o=0;o+BL<=u.length;o+=BL)a.push(chi(u.subarray(o,o+BL))<340);return a};
 const decode=(s,hex)=>{if(hex){const u=new Uint8Array(Math.min(s.length>>1,49152));for(let i=0;i<u.length;i++)u[i]=parseInt(s.substr(i*2,2),16);return u}const b=atob(s.slice(0,Math.min(65536,s.length)&~3).replace(/-/g,'+').replace(/_/g,'/'));return Uint8Array.from(b,c=>c.charCodeAt(0))};
 const DOC=/\.(md|map|d\.[cm]?ts|markdown|rst)$|(^|\/)(licen[cs]es?|notice|changelog|authors|third.?party)[^\/]*$/i;
 const NOISE=/(^|\.)(w3\.org|schema\.org|example\.(com|org|net)|json-schema\.org|mozilla\.org|whatwg\.org|ietf\.org|npmjs\.(com|org)|nodejs\.org|wikipedia\.org|stackoverflow\.com|reactjs\.org|react\.dev|openxmlformats\.org|purl\.org|apache\.org|opensource\.org|unicode\.org|ecma-international\.org|digicert\.com|adobe\.com|xmlsoap\.org|chromium\.org|crbug\.com|test|local|localhost|invalid|example)$/i;
 // public table of numbers that OpenSSL and BoringSSL carry for the P-256 curve; accepted only when every byte matches
 const P256='e373124f67e14a9deeb7a334cf17b3f0bcc262499061a3377788a357570e70d2';
 const inside=(w,from,to)=>{const o=w.search(/\)\s*\{|=>\s*\{/);if(o<0||o>from+40)return true;let d=0;for(let i=w.indexOf('{',o);i<to;i++){if(w[i]==='{')d++;else if(w[i]==='}'&&!--d)return false}return true};
 const CACHED=/\.(jsc|owl-cjs-cache)$/i;
 // Numbered switches. Claude and others replace each feature name by a number made from it. The same sum is done here on every name found in the files, to put names back.
 const hashName=s=>{let h=0;for(let i=0;i<s.length;i++)h=((h<<5)-h+s.charCodeAt(i))|0;return String(h>>>0)};
 const NOCALL=/(?:includes|startsWith|endsWith|indexOf|split|test|match|BigInt|Number|parseInt|parseFloat|String|join|concat|replace|setAttribute|Date|push|has|add|return|if|padStart|setTimeout)$/;
 function switchesIn(t,sw,names){
  if(!/["'`(=.](?:__gb__)?[1-9]\d{6,9}["'`.]/.test(t)&&!/["'`][a-z]\w*[_-]\w/.test(t))return;
  const alias=new Map;for(const m of t.matchAll(/[{,\s]([A-Za-z][A-Za-z0-9]{6,70}):\(\)=>([\w$]{1,6})(?=[,}])/g))alias.set(m[2],m[1]);for(const m of t.matchAll(/exports\.([A-Za-z]\w{6,70})=([\w$]{1,6})(?=[;,])/g))alias.set(m[2],m[1]);
  const owner=i=>{const s=t.slice(Math.max(0,i-260),i);let a='';for(const m of s.matchAll(/function\*? ([\w$]{1,60})\(|[\s,;]([\w$]{1,60})=(?:async ?)?(?:\([^()]{0,40}\)|[\w$]+)=>/g))a=m[1]||m[2];return a};
  const near=i=>{const o=Math.max(0,i-280),s=t.slice(o,i+420),c=i-o;let best='',bs=1e9;
   for(const m of s.matchAll(/(["`])((?:(?!\1)[^\\\n$]){6,110})/g)){const x=m[2];let w;if(/^\[[\w :-]{3,40}\] /.test(x))w=0;else if(/^[A-Za-z][\w'’,:-]*(?: [\w'’(),:.%-]+){2,}/.test(x)&&!/[;={}<>]|(?:^| )(?:flex|min-w|text-|px-|py-|bg-|items-|gap-)/.test(x))w=150;else if(/^[a-z][a-zA-Z0-9]*(?:[_.\/-][A-Za-z0-9]+)+$/.test(x)&&!/^data-|^__gb|chunk-|^sentry-|^(?:text|application|image)\/|^(?:toLower|toUpper|min|max|flex|items|justify|rounded|shrink)[-A-Z]|\.js$/.test(x))w=220;else continue;const d=Math.abs(m.index-c)+w;if(d<bs){bs=d;best=x}}
   if(!best)for(const m of s.matchAll(/[.{,]([a-z]+(?:[A-Z][a-z]+){2,})\b/g)){const d=Math.abs(m.index-c);if(d<bs&&!/^(?:toLower|toUpper|toLocale|to[A-Z]|get[A-Z]\w{1,7}$|addEvent|removeEvent)/.test(m[1])){bs=d;best=m[1]}}
   try{best=decodeURIComponent(escape(best))}catch(e){best=best.replace(/[^ -~]+/g,' ')}
   return best.replace(/\s+/g,' ').slice(0,90)};
  const put=(id,i,k)=>{if(!(+id<2**32)||/^(?:20[12]\d[01]\d[0-3]\d|(\d)\1+|\d?23456789\d?|1234567\d*)$/.test(id))return;let e=sw.get(id);if(!e)sw.set(id,e={k:0,n:0,fn:'',h:[]});e.k|=k;e.n++;
   if(i<0)return;if(!e.fn){const a=owner(i);const b=alias.get(a)||a;if(/[a-z][A-Z].*[a-z]/.test(b)&&b.length>7)e.fn=b}if(e.h.length<3){const h=near(i);if(h&&!e.h.includes(h))e.h.push(h)}};
  for(const m of t.matchAll(/(\.?)__gb__(\d{5,10})(\.?)/g))put(m[2],m[1]||m[3]?-1:m.index,1);
  for(const m of t.matchAll(/\(\s*["'`]([1-9]\d{6,9})["'`]\s*[,)]/g))if(!NOCALL.test(t.slice(Math.max(0,m.index-14),m.index)))put(m[1],m.index,2);
  for(const m of t.matchAll(/[\w$]=["'`]([1-9]\d{6,9})["'`]/g)){let i=m.index;const v=/[\w$]+$/.exec(t.slice(Math.max(0,i-30),i+1))[0].replace(/\$/g,'\\$');if(+m[1]<2**32){const u=new RegExp('[(,]'+v+'[,)]').exec(t.slice(i,i+60000));if(u)i+=u.index}put(m[1],i,4)}
  for(const m of t.matchAll(/[{,]["']?([1-9]\d{5,9})["']?:\{rule:["']/g))put(m[1],-1,2);
  for(const m of t.matchAll(/\b(?:gate|flag|fetchedAs|feature|featureKey|killswitch|killSwitch|gateId|flagId):["'`]([1-9]\d{6,9})["'`]/g))put(m[1],m.index,2);
  for(const m of t.matchAll(/(?:\(["'][\w-]{1,40}["'],|[{,]\d:)["'`]([1-9]\d{8,9})["'`]/g))put(m[1],m.index,2);
  for(const m of t.matchAll(/\?["']([1-9]\d{6,9})["']:["']([1-9]\d{6,9})["']/g)){put(m[1],m.index,2);put(m[2],m.index,2)}
  const rd=new Set;for(const m of t.matchAll(/\((?:[\w$]+,)?["'`]__gb__/g)){const c=/([\w$]+)$/.exec(t.slice(Math.max(0,m.index-12),m.index));if(c)rd.add(c[1])}
  for(const m of t.matchAll(/["'`]([a-z][a-z0-9]*(?:[_-][A-Za-z0-9]+)+)["'`]/g)){const n=m[1];if(n.length>70)continue;const h=hashName(n);if(!names.has(h)&&names.size<4e5)names.set(h,n);
   if(rd.size){const c=/([\w$]+)\((?:[\w$]+,)?$/.exec(t.slice(Math.max(0,m.index-24),m.index));if(c&&rd.has(c[1])&&/_/.test(n))put(h,m.index,8)}}
 }
 const LISTED=/^(switches|tracking|persist|programs|defences|hardware)$/;
 const latin=new TextDecoder('latin1');
 // the browser's latin1 decoder alters bytes 80 to 9f, so file starts are read one byte at a time
 const start=u=>String.fromCharCode(...u);
 const bytes=async(b,a,z)=>new Uint8Array(await b.slice(a,z).arrayBuffer());
 const clean=s=>s.replace(/[^\x20-\x7e]+/g,' ').trim();
 const CAP=700*1048576;
 async function limited(stream){let n=0;const parts=[],r=stream.getReader();for(;;){const{done,value}=await r.read();if(done)break;n+=value.length;if(n>CAP){r.cancel();throw Error('larger than 700 MB when unpacked')}parts.push(value)}return new Blob(parts)}
 const sha=async b=>{try{return[...new Uint8Array(await crypto.subtle.digest('SHA-256',await b.arrayBuffer()))].map(x=>x.toString(16).padStart(2,'0')).join('')}catch(e){return''}};
 // text that was only compressed can be read again, so it is not scrambled
 const readable=async u=>{let n=0,ok=0;try{const w=new DecompressionStream('deflate-raw'),k=w.writable.getWriter();k.write(u).catch(()=>{});k.close().catch(()=>{});const r=w.readable.getReader();for(;;){const{done,value}=await r.read();if(done)break;n+=value.length;for(const x of value)if((x>31&&x<127)||x===9||x===10||x===13)ok++;if(n>65536)break}}catch(e){}return n>u.length&&ok/n>.95};
 const unzip=(b,kind)=>limited(b.stream().pipeThrough(new DecompressionStream(kind)));
 function wasmImports(u,at){ // names of the outside functions a WebAssembly program asks for
  let p=at+8;const out=[];
  const leb=()=>{let r=0,s=0,c;do{if(p>=u.length)throw 0;c=u[p++];r+=(c&127)*2**s;s+=7}while(c&128);return r};
  const str=()=>{const n=leb();if(n>4096)throw 0;const s=latin.decode(u.subarray(p,p+n));p+=n;return s};
  try{while(p<u.length){const id=u[p++],len=leb(),end=p+len;if(id>13)break;if(id===2){let n=leb();while(n--){const m=str(),f=str(),k=u[p++];if(k===0)leb();else if(k===1){p++;const fl=leb();leb();if(fl&1)leb()}else if(k===2){const fl=leb();leb();if(fl&1)leb()}else if(k===3)p+=2;else throw 0;if(k===0)out.push(clean(m+'.'+f))}return out}p=end}}catch(e){}
  return out}
 return async function scan(inputs,tick){
  const R={files:0,bytes:0,checks:{},found:{},hosts:{},off:{},closed:[],map:[],pkg:null,sig:{},inv:[],sha:[],oss:null,flags:{},says:{},settings:[],named:new Set};const sw=new Map,words=new Map;let service=false;const parts=makeParts();const jscs=[],names=new Set,packs=new Map,texts=new Set;let notices=false;let seen=0;const total=inputs.reduce((n,i)=>n+i.blob.size,0)||1;let doneBytes=0,top=0,last=0;
  const report=path=>{const t=Date.now();if(t-last>120){last=t;tick({path,files:R.files,part:Math.min(.99,doneBytes/total)})}};
  const add=(id,path,text,n,engineFile)=>{const f=R.found[id]??={id,n:0,files:0,ev:[],own:0,_p:new Set};f.n+=n;if(!f._p.has(path)){f._p.add(path);f.files++;if(!engineFile)f.own++}if(f.ev.length<12&&f.ev.filter(e=>e.path===path).length<3)f.ev.push({path,text:clean(text).slice(0,260),eng:!!engineFile})};
  const see=(key,path,text,n)=>{const c=R.checks[key]??={n:0,ev:[],_p:new Set};c.n+=n;c._p.add(path);if(c.ev.length<5&&!c.ev.some(e=>e.path===path))c.ev.push({path,text:clean(text).slice(0,260)})};
  // sentences the application shows to its user, kept when they describe something it can do
  const weigh=s=>(CHOICE.test(s)?0:2)+(/[{<]/.test(s)?1:0)+(s.length<25||s.length>200?1:0);
  const says=(path,t)=>{const lang=/(?:^|\/)en(?:[-_](?:US|GB))?(?:\/[^\/]+)?\.json$/i.test(path);if(lang)for(const m of t.matchAll(/:\s*"((?:[^"\\]|\\.){2,11})"/g))parts.read(m[1]);
   for(const m of t.matchAll(lang?/:\s*"((?:[^"\\]|\\.){12,300})"/g:/\bdefaultMessage:\s*(?:"((?:[^"\\]|\\.){12,300})"|'((?:[^'\\]|\\.){12,300})'|`([^`$]{12,300})`)/g)){let s=m[1]||m[2]||m[3];parts.read(s);
    for(const k in SAYS){if(!SAYS[k].test(s)||/, *(?:select|plural),/.test(s))continue;let x=s;try{x=decodeURIComponent(escape(s))}catch(e){}x=x.replace(/\\u([0-9a-f]{4})/gi,(_,h)=>String.fromCharCode(parseInt(h,16))).replace(/\\n/g,' ').replace(/\\(.)/g,'$1').replace(/\s+/g,' ').trim();
     const a=R.says[k]??=[];if(!a.some(y=>y.text===x)){a.push({text:x.slice(0,300),choice:CHOICE.test(x)});a.sort((p,q)=>weigh(p.text)-weigh(q.text)||p.text.length-q.text.length);a.length=Math.min(a.length,3)}}}};
  const shut=(path,why)=>{if(R.closed.length<40)R.closed.push({path,why})};
  async function zipDir(b){
   const tl=Math.min(b.size,65557),t=await bytes(b,b.size-tl,b.size),v=new DataView(t.buffer);
   for(let i=t.length-22;i>=0;i--)if(v.getUint32(i,true)===0x06054b50&&i+22+v.getUint16(i+20,true)<=t.length){
    let n=v.getUint16(i+10,true),size=v.getUint32(i+12,true),off=v.getUint32(i+16,true),end=b.size-tl+i;
    if(n===0xffff||size===0xffffffff||off===0xffffffff){if(i<20||v.getUint32(i-20,true)!==0x07064b50)return null;const q=Number(v.getBigUint64(i-12,true)),z=await bytes(b,q,q+56),y=new DataView(z.buffer);if(z.length<56||y.getUint32(0,true)!==0x06064b50)return null;n=Number(y.getBigUint64(32,true));size=Number(y.getBigUint64(40,true));off=Number(y.getBigUint64(48,true));end=q}
    const start=end-size,delta=start-off;if(start<0||size>200e6)return null;
    const d=await bytes(b,start,end),w=new DataView(d.buffer),dec=new TextDecoder,list=[];let p=0;
    while(p+46<=d.length&&w.getUint32(p,true)===0x02014b50){const fl=w.getUint16(p+8,true),m=w.getUint16(p+10,true);let cs=w.getUint32(p+20,true),us=w.getUint32(p+24,true),nl=w.getUint16(p+28,true),xl=w.getUint16(p+30,true),cl=w.getUint16(p+32,true),lo=w.getUint32(p+42,true);const name=dec.decode(d.subarray(p+46,p+46+nl));
     let x=p+46+nl,xe=x+xl;while(x+4<=xe){const id=w.getUint16(x,true),l=w.getUint16(x+2,true);let y=x+4;if(id===1){const g=()=>{const r=Number(w.getBigUint64(y,true));y+=8;return r};if(us===0xffffffff)us=g();if(cs===0xffffffff)cs=g();if(lo===0xffffffff)lo=g()}x+=4+l}
     if(!name.endsWith('/'))list.push({name,m,cs,us,lo:lo+delta,enc:fl&1});p+=46+nl+xl+cl}
    return list.length?list:null}
   return null}
  async function leaf(path,b,head){
   R.files++;R.bytes+=b.size;report(path);
   const base=path.split('/').pop(),hs=start(head),isExe=/^MZ|^\x7fELF/.test(hs)||(head[0]===0xcf&&head[1]===0xfa&&head[2]===0xed)||(head[0]===0xca&&head[1]===0xfe&&head[2]===0xba&&head[3]===0xbe);
   const dir=path.slice(0,-base.length);
   if(/^(licen[cs]es?|copying|unlicense|notice)/i.test(base))texts.add(dir);
   if(!/node_modules\//.test(path)&&!/chromium/i.test(base)&&/third.?party|open.?source|notices?\b|licen[cs]es\b|credits|acknowledg/i.test(base)&&/\.(txt|md|html?|json|rtf|csv)$|^[^.]+$/i.test(base)&&b.size>300)notices=true;
   if(/node_modules\/(@[^\/]+\/)?[^\/]+\/package\.json$/.test(path)&&b.size<2e6)try{const j=JSON.parse(await b.text());if(j.name&&j.version)packs.set(dir,[String(j.name).slice(0,80),String(j.license?.type||j.license||j.licenses?.[0]?.type||'').slice(0,60)])}catch(e){}
   let hot=0;const mark=(id,eng)=>{const l=eng?1:LEVEL[id];if(l>hot)hot=l};
   if(base==='package.json'&&b.size<2e6){const d=path.split('/').length;if(!/node_modules\//.test(path)&&(!R.pkg||d<R.pkg.d)){try{const j=JSON.parse(await b.text());if(j.name&&j.version)R.pkg={d,name:String(j.productName||j.displayName||j.name).slice(0,80),version:String(j.version).slice(0,40)};const o=Object.entries(j.optionalDependencies||{}).filter(x=>/win32|darwin|linux/.test(x[0]+x[1]));if(d<=3&&o.length)shut(path,'The main program comes in separate packages that are not in this file. To check it, get the one for your computer with npm pack, for example: '+(String(o[0][1]).startsWith('npm:')?o[0][1].slice(4):o[0][0]+'@'+o[0][1]))}catch(e){}}}
   if(/^AndroidManifest\.xml$|^AppxManifest\.xml$/.test(base)&&!R.pkg){const s=latin.decode(await bytes(b,0,200000));const m=/<Identity[^>]*\bName="([^"]+)"/.exec(s),v=/<Identity[^>]*\bVersion="([^"]+)"/.exec(s);if(m)R.pkg={d:9,name:m[1],version:v?v[1]:''}}
   let eng=/electron framework|libffmpeg|ffmpeg\.dll|libgles|libegl|swiftshader|d3dcompiler|dxcompiler|dxil\.dll|vulkan-1|chrome_crashpad/i.test(path);
   if(isExe&&!eng&&b.size>1e8){let n=0;for(let o=0;o<b.size&&!n;o+=8388608){const t=latin.decode(await bytes(b,o,o+8388608));if(/chrome:\/\/tracing|chrome-devtools:\/\/|ChromeMain|third_party\/blink/.test(t))n=1}if(n)eng=true}
   for(const[key,lv,re]of CHECKS){re.lastIndex=0;if(re.test(base)){see(key,path,'File name: '+base,1);if(lv>hot)hot=lv}}
   if(/umber-?finch/i.test(base)){add('known',path,'File name: '+base,1);mark('known')}
   if(/\.node$/i.test(base)){add('native',path,'Add-on file: '+base,1);mark('native')}
   const ext=(/\.([a-z0-9]+)$/i.exec(base)||[])[1]?.toLowerCase(),sealed=SEALED.test(hs)||ftyp(hs);let note='',listed=isExe||hs.startsWith('\0asm');
   const flag=(id,text)=>{add(id,path,text,1,eng);mark(id,eng);listed=true};
   const kb=Math.max(1,Math.round(b.size/1024))+' KB';
   if(b.size>=2048&&!isExe&&!sealed&&!PLAIN.test(hs)){
    const u=await bytes(b,0,8388608),e=even(u),mix=chi(u)<400||(e.length>1&&e.filter(Boolean).length/e.length>=.8);let odd=0;const n=Math.min(u.length,4096);for(let i=0;i<n;i++)if(u[i]===0||(u[i]<9)||(u[i]>13&&u[i]<32&&u[i]!==27))odd++;
    let packed=null;if(mix&&b.size<6e7&&!(TRUE[ext]&&!TRUE[ext](hs)))packed=unpack(await bytes(b,0,b.size));
    if(packed)await walk(path+' (unpacked)',new Blob([packed]),4);
    else if(mix){if(TRUE[ext]&&!TRUE[ext](hs))flag('misname',`Named as .${ext}, but it holds ${kb} of scrambled bytes`);else if(ext==='br')shut(path,'Compressed with a method (Brotli) that this scanner cannot open.');else if(!/^(onnx|gguf|safetensors|tflite|ggml)$/.test(ext||''))flag('locked',`${kb} of evenly scrambled bytes with no recognised file type`)}
    else if(odd/n>.02&&!/^[\t\n\r\x20-\x7e]{256}/.test(hs)&&!/^(\xff\xfe|\xfe\xff)/.test(hs)&&!USUAL.test(path)&&!CACHED.test(base)&&!(TRUE[ext]&&TRUE[ext](hs)))flag('odd',`${kb}, starts with: ${[...head.slice(0,12)].map(x=>x.toString(16).padStart(2,'0')).join(' ')}`)}
   if(TRUE[ext]&&(isExe||hs.startsWith('\0asm')))flag('misname',`Named as .${ext}, but it is a program`);
   if(CACHED.test(base))jscs.push([path,base.replace(/((\.(x64|arm64|ia32))?\.jsc|\.owl-cjs-cache)$/i,'')]);else if(/^[cm]?js$/.test(ext||''))names.add(base);
   if(hs.startsWith('\x89PNG')&&b.size<5e7){const t=latin.decode(await bytes(b,0,b.size)),p=t.lastIndexOf('IEND');if(p>0&&t.length-p-8>1024)flag('misname',`${Math.round((t.length-p-8)/1024)} KB of extra data hidden after the end of the picture`)}
   if(isExe&&!eng&&b.size>131072&&b.size<6e7){const u=await bytes(b,0,b.size),e=even(u);for(let k=0;k+151552<=u.length;k+=32){if(u[k]!==60||u[k+1]!==20||u[k+2]!==169||u[k+3]!==24||u[k+4]!==212||u[k+5]!==48)continue;const h=[...new Uint8Array(await crypto.subtle.digest('SHA-256',u.slice(k,k+151552)))].map(x=>x.toString(16).padStart(2,'0')).join('');if(h===P256)for(let j=Math.floor(k/BL);j*BL<k+151552;j++)e[j]=false}let run=0,best=0;for(const x of e){run=x?run+1:0;if(run>best)best=run}if(best>=4)flag('section',`About ${best*32} KB of evenly scrambled bytes inside this program`)}
   const media=sealed||(MEDIA.test(base)&&ext!=='svg');
   if(isExe&&b.size>1e6){let hi=0;const N=40;for(let i=0;i<N;i++){const o=Math.floor(b.size*.03+(b.size*.94-65536)*i/(N-1)),u=await bytes(b,o,o+65536),h=new Float64Array(256);for(const x of u)h[x]++;let s=0;for(const x of h)if(x)s-=x/u.length*Math.log2(x/u.length);if(s>7.9)hi++}if(hi/N>.6)shut(path,'This installer keeps its contents compressed. Install the app, then inspect its installed folder.')}
   if(!media&&!DOC.test(path)){
    const STEP=8388608;let sawE=0,sawC=0,sawB=0;const hits=[],inner=[];
    for(let o=0;o<b.size;o+=STEP){
     const u=await bytes(b,Math.max(0,o-512),o+STEP);let t=latin.decode(u);const bin=isExe||t.slice(0,4096).includes('\0');
     let at=bin?t.indexOf('\0asm\x01\0\0\0'):-1,k=0;while(at>=0&&k<20){k++;if(at+o>0&&u[at+8]>13){at=t.indexOf('\0asm\x01\0\0\0',at+8);continue}const im=wasmImports(u,at);const lib=KNOWNWASM.test(path);hits.push([lib?'wasm':'wasmx',(at===0&&o===0?'WebAssembly program':'WebAssembly program tucked inside this file')+(im.length?'. Asks the app for: '+im.slice(0,10).join(', '):''),1]);at=t.indexOf('\0asm\x01\0\0\0',at+8)}
     if(!bin&&t.includes('AGFzbQEAAA'))hits.push(['wasm','WebAssembly program stored as text inside this script',1]);
     if(bin){const w=t.match(/(?:[\x20-\x7e]\0){6,}/g);if(w)t+='\n'+w.join('\n').replace(/\0/g,'');if(!sawE)sawE=t.includes('Electron/');if(!sawC)sawC=t.includes('Chromium');if(!sawB)sawB=/\bBun v\d|NODE_SEA_BLOB/.test(t)}
     if(!bin){
      for(const[re,hex]of[[/[A-Za-z0-9+\/_-]{3000,}/g,0],[/[0-9a-f]{6000,}/gi,1]])for(const m of t.matchAll(re)){if(!hex&&/^[0-9a-f]+$/i.test(m[0].slice(0,400)))continue;let u;try{u=decode(m[0],hex)}catch(x){continue}const z=start(u.subarray(0,12));if(SEALED.test(z)||PLAIN.test(z))continue;const inside=m[0].length<3e7&&unpack(fromText(m[0],hex));if(inside){if(inner.length<40)inner.push(inside);continue}if(/^\x78[\x01\x9c\xda]/.test(z)||chi(u)>360||(!hex&&await readable(u)))continue;hits.push(['blob',`${Math.round(m[0].length/1024)} KB of scrambled data written as text: ${m[0].slice(0,60)}…`,1])}
      const ob=t.match(/\b_0x[0-9a-f]{4,6}\b/g);if(ob&&ob.length>=30)hits.push(['mangled',`${ob.length} scrambled names such as ${[...new Set(ob)].slice(0,4).join(', ')}`,1])}
     for(const[id,,re]of RULES){re.lastIndex=0;let m,n=0,first=[];const names=new Set;while((m=re.exec(t))&&n<500){if(LISTED.test(id)){const c=t.slice(Math.max(0,m.index-90),m.index+m[0].length+90);if(/(?:[\w-]+(?:\.[\w-]+)+(?:\s|\\n)+){4}/.test(c)||/(?:[\w-]+\|){7}/.test(c)||/(?:[a-z][a-z0-9-]* ){11}/.test(c)||/["']\/etc["']|\/Library\/KeyBindings|["']Library\/Scripts["']|LaunchDaemons\/com\.apple/.test(c))continue}n++;if(id==='off')R.off[m[0]]=(R.off[m[0]]||0)+1;else{const key=m[0].toLowerCase();if(!names.has(key)&&first.length<3){names.add(key);first.push(t.slice(Math.max(0,m.index-70),m.index+m[0].length+90))}}}
      if(n&&id!=='off')first.forEach((s,i)=>hits.push([id,s,i?0:n]))}
     if(!bin&&/^([cm]?js|json)$/.test(ext||''))says(path,t);
     if(!bin&&!eng&&/^[cm]?js$/.test(ext||''))parts.look(path,t,b.size<=STEP);
     for(const[key,lv,re]of CHECKS){re.lastIndex=0;const m=re.exec(t);if(m){see(key,path,t.slice(Math.max(0,m.index-70),m.index+m[0].length+90),1);if(!eng&&lv>hot)hot=lv}}
     if(!bin){
      const at=re=>[...t.matchAll(re)].map(m=>m.index),run=at(/WebAssembly\.(?:instantiate|compile|Module)|new Function\(|\brunIn(?:This|New)?Context\(|process\.dlopen\(|new (?:\w+\.)?Script\(|SourceTextModule\(/g),hard=run.filter(i=>!t.startsWith('new Function(',i)),dec=at(/createDecipher(?:iv)?\b|subtle\.decrypt|aes-(?:128|256)-(?:gcm|ctr|cbc)|AES-GCM|chacha20/gi),net=at(/\bfetch\(|\bnet\.request\(|\bhttps?\.(?:get|request)\(|\baxios[.(]/g);
      if(dec.length)R.sig.decrypt=1;if(hard.length)R.sig.run=1;
      const near=(a,b,d)=>{let j=0,n=0,s='';for(const x of a){while(j<b.length&&b[j]<x-d)j++;if(j<b.length&&b[j]<x+d){n++;s||=t.slice(Math.max(0,x-60),x+110)+' … '+t.slice(b[j],b[j]+90)}}return n?[s,n]:0};
      const u=near(dec,run,3000),f=near(net,hard,1200);if(u)hits.push(['unlock',...u]);if(f)hits.push(['fetchrun',...f]);
      // a way in: something arrives from outside and is run as code or as a command a moment later
      for(const m of t.matchAll(/(?:onmessage\s*=|\.on\(\s*["'](?:message|data)["']\s*,|addEventListener\(\s*["']message["']\s*,)\s*(?:async\s*)?(?:function\s*)?\(?\s*\{?\s*([\w$]+)/g)){const v=m[1].replace(/\$/g,'\\$'),w=t.slice(m.index,m.index+500),k=new RegExp('(?:\\beval|new Function|(?<![\\w$.])exec|(?:\\bcp|child_?[pP]rocess|\\bshell)\\.exec|\\bexecSync|\\bspawn(?:Sync)?|\\brunIn(?:This|New)?Context)\\(\\s*(?:JSON\\.parse\\(|String\\(|\`)?[^,;)]{0,40}(?<![\\w$])'+v+'(?![\\w$])').exec(w);if(k&&inside(w,m[0].length,k.index))hits.push(['rce',w.slice(0,k.index+k[0].length+60),1])}
      for(const m of t.matchAll(/(?:\beval|new Function|(?<![\w$.])exec|\bexecSync)\(\s*await\s*\(?\s*(?:await\s+)?(?:\(\s*await\s+)?(?:fetch|axios(?:\.get)?|got|net\.fetch)\(/g))hits.push(['rce',t.slice(Math.max(0,m.index-60),m.index+160),1]);
      const d=near(at(/\b(?:https?|net|http2)\.createServer\(|\bcreateServer\(|new (?:\w+\.)?WebSocketServer\(/g),at(/\.listen\(|\bport:/g),1500);if(d)hits.push(['door',...d]);
      const g=/appendSwitch\(\s*["'`]remote-debugging|--remote-debugging-port=|--inspect(?:-brk)?=/.exec(t);if(g)hits.push(['door',t.slice(Math.max(0,g.index-70),g.index+110),1])}
     // names of switches the maker can flip: the best early sign of a feature nobody announced
     if(!bin&&(/^([cm]?js|html?)$/.test(ext||''))){service=service||/growthbook|statsig|__gb__/i.test(t);if(sw.size<20000)switchesIn(t,sw,words)}
     if(Object.keys(R.flags).length<3000)for(const m of t.matchAll(/\b(?:checkGate|getFeatureGate|isFeatureEnabled|getFeatureFlag|getFeatureValue|getExperiment|getDynamicConfig|useGate|useGateValue|useFeatureFlag|useFeatureIsOn|useFeatureValue|evalFeature|checkStatsigFeatureGate\w*|featureFlag|isGateEnabled)\(\s*["'`]([\w.:-]{3,80})["'`]/g))R.flags[m[1]]=1;
     // the graphics card’s name read together with several other details of the computer: a fingerprint taken by page code
     if(!bin&&!eng){for(const m of t.matchAll(/UNMASKED_RENDERER_WEBGL|\b37446\b/g)){const w=t.slice(Math.max(0,m.index-3500),m.index+3500),k=['hardwareConcurrency','deviceMemory','maxTouchPoints','colorDepth','webdriver','navigator.plugins|\\bplugins\\b','languages','toDataURL\\(','OfflineAudioContext','getHighEntropyValues','resolvedOptions\\(\\)\\.timeZone','measureText\\('].filter(x=>new RegExp(x).test(w));if(k.length>4){add('pageprint',path,'Reads the graphics card’s name and '+k.length+' more details: '+k.map(x=>/plugins/.test(x)?'plugins':x.replace(/[\\()]/g,'')).join(', '),1);break}}
      // a note in the code that warns people not to look into it
      const n=/["'`]([^"'`]{0,400}\b(?:decrypting|deobfuscating|hooking|tracing|debugging)\b[^"'`]{0,60}\b(?:hooking|tracing|debugging|reverse.engineering)\b[^"'`]{0,260}\b(?:unauthori[sz]ed|evasion|bypass|prohibited|not permitted)[^"'`]{0,200})/i.exec(t);if(n)add('warning',path,n[1].slice(0,240),1)}
     // addresses given to a setting, such as “siftCdnHost”, and addresses written without https
     if(!bin&&!eng){for(const m of t.matchAll(/["'`]([a-z0-9-]+(?:\.[a-z0-9-]+){1,4}\.(?:com|ai|io|net|org|dev|app|co|eu))["'`]/g))if(R.named.size<4000)R.named.add(m[1]);
      for(const m of t.matchAll(/\b([A-Za-z_]\w{2,50}(?:Host|HOST|Hostname|Url|URL|Domain|Endpoint|_host|_url|_domain|_endpoint))["']?\s*[:=]\s*["'`](?:https?:)?(?:\/\/)?([a-z0-9-]+(?:\.[a-z0-9-]+)+)/g)){const v=/\.url$/.test(m[2])?null:bySetting(m[1]);if(v&&!R.settings.some(s=>s.address===m[2])&&R.settings.length<60)R.settings.push({service:v[0],setting:m[1],address:m[2],path,under:!v[3].test(m[2])&&!m[2].split('.').slice(-2).join('.').includes(v[0].toLowerCase().split(/[ .]/)[0]),text:clean(t.slice(Math.max(0,m.index-60),m.index+m[0].length+60))})}}
     for(const m of t.matchAll(/\b(?:https?|wss?):\/\/([a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,18})(?![a-z0-9.-])/gi)){const h=m[1].toLowerCase();if(!NOISE.test(h)){if(R.hosts[h])R.hosts[h]++;else if(Object.keys(R.hosts).length<1500)R.hosts[h]=1}}
     if(b.size>STEP)report(path)}
    if(isExe&&b.size>3e7&&sawE&&sawC&&!sawB)eng=true;
    const kinds=new Set(hits.map(h=>h[0]).filter(i=>/^(hardware|defences|network|programs|activity)$/.test(i)));
    if(kinds.size>=3&&!eng&&b.size<2e7&&kinds.has('hardware')&&kinds.has('defences'))hits.push(['profile','This one file covers: '+[...kinds].map(k=>({hardware:'hardware IDs',defences:'security setup',network:'network',programs:'running programs',activity:'input or idle time'})[k]).join(', '),1]);
    for(const[id,s,n]of hits){add(id,path,s,n,eng);mark(id,eng);if(/^(wasmx|blob|mangled|profile)$/.test(id))listed=true}
    // what was packed inside a script is read as well
    for(const[i,x]of inner.entries())await walk(path+' (packed data '+(i+1)+')',new Blob([x]),4)}
   if(hot===3&&!eng&&b.size<1e8&&R.sha.length<60){const h=await sha(b);if(h)R.sha.push([path,h])}
   if(listed&&!eng&&R.inv.length<1200)R.inv.push([path.split('/').slice(1).join('/')||base,b.size,hot]);
   R.map.push({p:path,s:b.size,l:hot});if(R.map.length>4000){R.map.sort((a,b)=>b.l-a.l||b.s-a.s);R.map.length=1500}
  }
  async function walk(path,b,depth){
   if(!b.size)return;const head=await bytes(b,0,520),hs=start(head),dv=new DataView(head.buffer);
   if(depth<5){
    if(head.length>=20&&dv.getUint32(0,true)===4&&hs.slice(16,40).includes('"files"')){
     const jl=dv.getUint32(12,true),base=8+dv.getUint32(4,true);let j;try{j=JSON.parse(new TextDecoder().decode(await bytes(b,16,16+jl)))}catch(e){shut(path,'The app archive is damaged.');return leaf(path,b,head)}
     const go=async(node,p)=>{for(const[k,v]of Object.entries(node.files||{})){const q=p+'/'+k;if(v.files)await go(v,q);else if(!v.link&&!v.unpacked&&v.offset!=null){const o=base+Number(v.offset);await walk(q,b.slice(o,o+v.size),depth+1)}}};return go(j,path)}
    if(/^(PK\x03\x04|Cr24|MZ)/.test(hs)){const l=await zipDir(b);if(l){for(const e of l){const q=path+'/'+e.name;if(e.enc){shut(q,'Protected by a password.');continue}
      try{const lh=await bytes(b,e.lo,e.lo+30),w=new DataView(lh.buffer);if(lh.length<30||w.getUint32(0,true)!==0x04034b50)throw Error('damaged');const s=e.lo+30+w.getUint16(26,true)+w.getUint16(28,true),raw=b.slice(s,s+e.cs);if(e.m!==0&&e.m!==8)throw Error('unusual compression');const part=doneBytes;await walk(q,e.m?await unzip(raw,'deflate-raw'):raw,depth+1);if(!depth)doneBytes=part+e.cs}catch(x){shut(q,'Could not be unpacked: '+(x.message||'damaged')+'.')}}
      return}else if(hs.startsWith('PK\x03\x04'))shut(path,'This archive is damaged or incomplete, so its contents were not checked. Download it again.')}
    if(head[0]===0x1f&&head[1]===0x8b){try{const n=await unzip(b,'gzip');return await walk(path.replace(/\.gz$/i,'').replace(/\.tgz$/i,'.tar'),n,depth+1)}catch(x){shut(path,'Could not be unpacked: '+(x.message||'damaged')+'.')}}
    // plain zlib data: if it opens, it is only compressed, so read what is inside
    if(head[0]===0x78&&head.length>2&&(head[0]*256+head[1])%31===0){let n=null;try{n=await unzip(b,'deflate')}catch(x){}if(n?.size)return walk(path+' (unpacked)',n,depth+1)}
    if(hs.slice(257,262)==='ustar'){let o=0,long='';while(o+512<=b.size){const h=await bytes(b,o,o+512);if(!h[0])break;const t=latin.decode(h),f=(a,n)=>t.slice(a,a+n).split('\0')[0],size=parseInt(f(124,12).trim(),8)||0,type=t[156];let name=(f(345,155)?f(345,155)+'/':'')+f(0,100);const body=b.slice(o+512,o+512+size);
      if(type==='L')long=(await body.text()).split('\0')[0];else if(type==='x'){const m=/\d+ path=([^\n]+)\n/.exec(await body.text());if(m)long=m[1]}else{if(long){name=long;long=''}if(type==='0'||type==='\0')await walk(path+'/'+name,body,depth+1)}
      o+=512+Math.ceil(size/512)*512;if(depth<=1)doneBytes=Math.max(doneBytes,total*Math.min(.99,o/b.size)*(inputs.length===1?1:0))}return}}
   if(b.size>512&&latin.decode(await bytes(b,b.size-512,b.size-508))==='koly'){shut(path,'This is a Mac disk image. Open it, then drop the app’s Contents/Resources folder here.');R.files++;R.bytes+=b.size;R.map.push({p:path,s:b.size,l:0});return}
   if(/^(7z\xbc\xaf|\xfd7zXZ|!<arch>|Rar!|\xed\xab\xee\xdb|MSCF|\xd0\xcf\x11\xe0)/.test(hs)&&!/\.(lib|a)$/i.test(path))shut(path,'This package type cannot be opened here. Install the app, then inspect its installed folder.');
   return leaf(path,b,head)}
  if(inputs.length===1&&inputs[0].blob.size<5e8){const h=await sha(inputs[0].blob);if(h)R.sha.push([inputs[0].path+' (the file you chose)',h])}
  let sum=0;for(const i of inputs){doneBytes=sum;try{await walk(i.path,i.blob,0)}catch(e){shut(i.path,'Could not be read: '+(e.message||'unknown reason')+'.')}sum+=i.blob.size;doneBytes=sum}
  for(const[p,n]of jscs)if(!names.has(n))add('mangled',p,'Program code stored in compiled form, with no readable copy in these files',1);
  if(packs.size){const all=[...packs],miss=[...new Set(all.filter(([d])=>!texts.has(d)).map(([,p])=>p[0]))],share=[...new Set(all.filter(([,p])=>/GPL|MPL|EUPL|CC-BY-SA/i.test(p[1])).map(([,p])=>p[0]+' ('+p[1]+')'))],none=[...new Set(all.filter(([,p])=>!p[1]||/UNLICENSED/i.test(p[1])).map(([,p])=>p[0]))];
   R.oss={n:new Set(all.map(([,p])=>p[0])).size,miss:miss.slice(0,80),m:miss.length,share:share.slice(0,40),none:none.slice(0,40),notices};
   if(miss.length&&!notices)for(const m of miss.slice(0,12))add('credit',m,'No licence text beside this package, and no general credits file was found',1)}
  R.found=Object.values(R.found).map(f=>({id:f.id,n:f.n,files:f.files,level:f.own?LEVEL[f.id]:1,engine:!f.own,ev:f.ev}));
  // the mass-produced add-on finding is background unless it sits beside others
  for(const k in R.checks){R.checks[k].files=R.checks[k]._p.size;delete R.checks[k]._p}
  R.found.sort((a,b)=>b.level-a.level||b.files-a.files);R.scripts=names;
  for(const n of Object.keys(R.flags)){const h=/^\d+$/.test(n)?n:hashName(n);words.set(h,/^\d+$/.test(n)?'':n);const e=sw.get(h);if(e)e.k|=8;else sw.set(h,{k:8,n:1,fn:'',h:[]})}
  const kept=[...sw].filter(([,e])=>e.k&8||service&&(e.k&1||sw.size>9));
  R.sw=kept.map(([id,e])=>{const n=words.get(id)||'';return[id,n,e.fn,e.h.filter(x=>x!==n).join('; '),e.n]}).sort((a,b)=>(b[1]?2:b[2]||b[3]?1:0)-(a[1]?2:a[2]||a[3]?1:0)||(a[1]||a[2]||a[3]).localeCompare(b[1]||b[2]||b[3]));
  R.flags=R.sw.map(x=>x[1]||x[0]);R.parts=parts.finish(words,R.sw.map(x=>x[1]).filter(Boolean));
  for(const[at,id,level]of[['check','pattern',3],['request','request',3],['cover','cover',2]]){const a=R.parts.list.filter(p=>p.at===at);if(a.length)R.found.push({id,level,n:a.length,files:new Set(a.flatMap(p=>p.ev.map(e=>e.path))).size,ev:a.flatMap(p=>p.ev.slice(0,1).map(e=>({path:e.path,text:p.n+': '+clean(e.text).slice(0,230),eng:false}))).slice(0,24)})}
  for(const p of R.parts.list)p.ev=p.ev.map(e=>({path:e.path,text:clean(e.text).slice(0,260)}));R.found.sort((a,b)=>b.level-a.level||b.files-a.files);
  R.named=[...new Set([...R.named,...Object.keys(R.hosts)])];R.hosts=Object.entries(R.hosts).sort((a,b)=>b[1]-a[1]).slice(0,300).map(x=>x[0]);R.off=Object.keys(R.off).sort().slice(0,60);
  R.map.sort((a,b)=>b.l-a.l||b.s-a.s);R.map=R.map.slice(0,innerCap);R.map.sort((a,b)=>a.p<b.p?-1:1);return R}
}
