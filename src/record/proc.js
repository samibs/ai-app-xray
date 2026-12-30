// Reads what Linux says about running programs. Needs no special rights, and only looks.
import {readdirSync,readFileSync,readlinkSync} from 'node:fs';

const text=f=>{try{return readFileSync(f,'utf8')}catch{return''}},link=f=>{try{return readlinkSync(f)}catch{return''}};
export function processes(){const all=new Map;for(const d of readdirSync('/proc')){if(!/^\d+$/.test(d))continue;const s=text(`/proc/${d}/stat`),e=s.lastIndexOf(')');if(e<0)continue;const f=s.slice(e+2).split(' ');all.set(+d,{pid:+d,parent:+f[1],born:f[19],name:s.slice(s.indexOf('(')+1,e)})}return all}
export const describe=p=>({...p,exe:link(`/proc/${p.pid}/exe`).replace(/ \(deleted\)$/,''),args:text(`/proc/${p.pid}/cmdline`).split('\0').filter(Boolean)});
// the app is every program that runs from its folder, and everything those start. A program can turn
// into another one while it keeps its number, so each is read again every time
export function members(all,folder){const now=new Map,look=p=>{let d=now.get(p.pid);if(!d)now.set(p.pid,d=describe(p));return d},inside=p=>{const d=look(p);return d.exe.startsWith(folder+'/')||(d.args[0]||'').startsWith(folder+'/')};
 const set=new Set([...all.values()].filter(inside).map(p=>p.pid));for(let more=true;more;){more=false;for(const p of all.values())if(!set.has(p.pid)&&set.has(p.parent)){set.add(p.pid);more=true}}
 return[...set].map(pid=>look(all.get(pid)))}
export function openFiles(pid){let n;try{n=readdirSync(`/proc/${pid}/fd`)}catch{return null}return n.map(f=>link(`/proc/${pid}/fd/${f}`)).filter(Boolean)}
export const amounts=pid=>{const s=text(`/proc/${pid}/io`),g=k=>+(new RegExp('^'+k+': (\\d+)','m').exec(s)?.[1]||0);return s?{read:g('rchar'),written:g('wchar')}:null};

const v4=h=>[6,4,2,0].map(i=>parseInt(h.slice(i,i+2),16)).join('.');
export function ip(h){if(h.length===8)return v4(h);const w=h.match(/.{8}/g).map(x=>x.match(/../g).reverse().join(''));if(/^0{16}0000ffff/i.test(w.join('')))return w[3].match(/../g).map(x=>parseInt(x,16)).join('.');
 const g=w.join('').match(/.{4}/g).map(x=>parseInt(x,16).toString(16));let a=-1,n=0;for(let i=0;i<8;i++){let j=i;while(j<8&&g[j]==='0')j++;if(j-i>n&&j-i>1){a=i;n=j-i}}return a<0?g.join(':'):g.slice(0,a).join(':')+'::'+g.slice(a+n).join(':')}
export const local=a=>/^127\.|^::1$|^0\.0\.0\.0$|^::$/.test(a);
export const home=a=>/^10\.|^192\.168\.|^172\.(?:1[6-9]|2\d|3[01])\.|^169\.254\.|^f[cd]|^fe80|^ff|^2(?:2[4-9]|3\d)\./i.test(a);
export function sockets(){const m=new Map;for(const k of['tcp','tcp6','udp','udp6'])for(const l of text('/proc/net/'+k).split('\n').slice(1)){const c=l.trim().split(/\s+/);if(c.length<10)continue;const[a,p]=c[2].split(':'),[,mine]=c[1].split(':');m.set(c[9],{kind:k.slice(0,3),to:ip(a),port:parseInt(p,16),own:parseInt(mine,16),waits:k.startsWith('tcp')&&c[3]==='0A',from:ip(c[1].split(':')[0])})}return m}
