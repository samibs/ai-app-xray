// Measures how much was sent to and received from each address. Only sizes are kept, never contents.
import {execFile} from 'node:child_process';
// The first message of a secure connection names the address that is wanted, in plain text. Everything after it is encrypted.
export function wanted(b){try{if(b[0]!==22||b[5]!==1)return'';let i=43;i+=1+b[i];i+=2+b.readUInt16BE(i);i+=1+b[i];const end=Math.min(b.length,i+2+b.readUInt16BE(i));i+=2;
 while(i+4<=end){const type=b.readUInt16BE(i),n=b.readUInt16BE(i+2);if(type===0){const k=b.readUInt16BE(i+7),s=b.toString('latin1',i+9,i+9+k);return s.length===k&&/^[\w-]+(?:\.[\w-]+)+$/.test(s)?s.toLowerCase():''}i+=4+n}}catch{}return''}
// The system's own list of open connections, with the amounts that it counted for each one
export const totals=text=>{const out=new Map;for(const l of text.split('\n')){const ino=/\bino:(\d+)/.exec(l)?.[1];if(!ino||ino==='0')continue;const g=k=>+(new RegExp('\\b'+k+':(\\d+)').exec(l)?.[1]||0);out.set(ino,{sent:g('bytes_acked')||g('bytes_sent'),received:g('bytes_received')})}return out};
export const ask=tool=>new Promise(r=>execFile(tool,['-tinHOe'],{timeout:3000,maxBuffer:3e7},(e,out)=>r(e?null:totals(out))));
// Connections of the quick kind (QUIC) are not in the system's list: what they sent is known, what they received is not.
// On those, messages under 100 bytes mostly confirm what was downloaded, so they are added up apart from the data.
// a connection may be counted in two ways; the larger number is the more complete one
export function flows(nets){const by=new Map;for(const n of nets.values()){const quick=!n.seen&&!n.name&&(n.kind==='udp'||n.own>0),k=[n.to,n.port,quick,n.name].join(' '),o=by.get(k),small=quick?n.small||0:0,sent=quick?n.own-small:n.sent;if(o){o.times++;o.sent+=sent;o.receipts+=small;o.received+=n.received;o.counted&&=!!n.seen;o.first=Math.min(o.first,n.first)}else by.set(k,{to:n.to,port:n.port,kind:quick?'udp':n.kind,name:n.name,counted:!quick&&(n.seen||!n.own),times:1,first:n.first,sent,receipts:small,received:n.received})}return[...by.values()].sort((a,b)=>b.sent-a.sent)}
