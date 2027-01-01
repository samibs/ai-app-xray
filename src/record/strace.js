import {wanted} from './amount.js';
// Reads the lines of strace, the standard Linux tool that lists what a program asks the system to do.
const raw=s=>{const b=[];for(let i=0;i<s.length;i++){if(s[i]!=='\\'){for(const x of Buffer.from(s[i]))b.push(x);continue}const o=/^[0-7]{1,3}/.exec(s.slice(i+1));if(o){b.push(parseInt(o[0],8));i+=o[0].length}else{const c=s[++i];b.push(({n:10,t:9,r:13,v:11,f:12})[c]??c.charCodeAt(0))}}return Buffer.from(b)},un=s=>raw(s).toString();
// the name inside a question to the name service, or null when the data is anything else
export function question(b){if(b.length<17||b.readUInt16BE(4)!==1||b[2]&0x80)return null;const l=[];let i=12;while(b[i]){const n=b[i];if(n>63||i+n>=b.length)return null;const w=b.toString('latin1',i+1,i+1+n);if(!/^[\w-]+$/.test(w))return null;l.push(w);i+=n+1}return l.length>1&&b[i]===0&&b[i+1]===0&&b[i+3]===0&&b[i+4]===1?l.join('.').toLowerCase():null}
const STR='"((?:[^"\\\\]|\\\\.)*)"';
export function reader(emit){const half=new Map;
 return line=>{let m=/^(?:\[pid\s+(\d+)\]\s+|(\d+)\s+)?(.*)$/.exec(line),pid=+(m[1]||m[2]||0),s=m[3],k;
  if((k=s.indexOf(' <unfinished ...>'))>0){half.set(pid,s.slice(0,k));return}
  if(m=/^<\.\.\. (\w+) resumed>\s?(.*)$/.exec(s)){const a=half.get(pid);half.delete(pid);if(a==null)return;s=a+m[2]}
  const ok=!/\)\s+= -1 (?!EINPROGRESS|EALREADY)/.test(s);
  if(/^open(?:at2?)?\(/.test(s)){const p=new RegExp('^open(?:at2?)?\\((?:(?:AT_FDCWD|\\d+)(?:<([^>]*)>)?, )?'+STR+'(.*)$').exec(s);if(!p)return;const real=/ = \d+<(.*)>\s*$/.exec(p[3]);let path=real?un(real[1]).replace(/ \(deleted\)$/,''):un(p[2]);if(path[0]!=='/'&&p[1])path=un(p[1])+'/'+path;path=path.replace(/\/{2,}/g,'/');emit({type:'file',pid,path,ok,write:/O_WRONLY|O_RDWR|O_CREAT/.test(p[3])})}
  else if(s.startsWith('execve(')){const p=new RegExp('^execve\\('+STR+', \\[(.*?)\\](?:, |\\.\\.\\.)').exec(s);if(p&&ok)emit({type:'program',pid,exe:un(p[1]),args:[...p[2].matchAll(new RegExp(STR,'g'))].map(x=>un(x[1]))})}
  else if(/^send(?:to|mmsg)\(/.test(s)){if(!ok)return;const ino=/^send\w+\(\d+<(?:[\w-]+:)?\[(\d+)\]>/.exec(s)?.[1];if(ino){const all=s.startsWith('sendto(')?+(/\)\s+= (\d+)/.exec(s)?.[1]||0):[...s.matchAll(/msg_len=(\d+)/g)].reduce((n,x)=>n+ +x[1],0),first=s.startsWith('sendto(')&&/^sendto\(\d+<[^>]*>, "\\26\\3/.test(s)?new RegExp(STR).exec(s):null;if(all)emit({type:'sent',pid,ino,bytes:all,wanted:first?wanted(raw(first[1])):''})}
   for(const x of s.matchAll(new RegExp('(?:^sendto\\(\\d+(?:<[^>]*>)?, |iov_base=)'+STR,'g'))){const b=raw(x[1]),v=/ResolveHostname.*?"name":"([\w.-]+)"/.exec(b.toString('latin1')),h=v?v[1]:question(b);if(h)emit({type:'name',pid,name:h})}}
  else if(s.startsWith('connect(')){const ino=/^connect\(\d+<(?:[\w-]+:)?\[(\d+)\]>/.exec(s)?.[1],port=+(/sin6?_port=htons\((\d+)\)/.exec(s)?.[1]||0),a=/inet_addr\("([^"]+)"\)|inet_pton\(AF_INET6, "([^"]+)"/.exec(s),u=/sun_path=@?"([^"]+)"/.exec(s);if(a&&port)emit({type:'address',pid,to:(a[1]||a[2]).replace(/^::ffff:(?=\d+\.)/,''),port,ok,...(ino?{ino}:{}),kind:/UDP|SOCK_DGRAM/.test(s)?'udp':'tcp'});else if(u&&ok)emit({type:'file',pid,path:un(u[1]),ok:true,write:false,service:true})}}}
