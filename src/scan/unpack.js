// Tells compressed data from encrypted data by opening it. What comes out is given back, so that it can be read too.
import zlib from 'node:zlib';

const LIMIT={maxOutputLength:64*1048576,info:true};
const uneven=u=>{const n=Math.min(u.length,1<<20),h=new Float64Array(256);for(let i=0;i<n;i++)h[u[i]]++;const e=n/256;let c=0;for(const x of h)c+=(x-e)**2/e;return c>400};
// each way in, and how many bytes of plain numbers may stand before the data (tables of letters start with three)
const WAYS=[['brotliDecompressSync',0],['inflateRawSync',0],['inflateRawSync',12],['inflateSync',0],['gunzipSync',0],['zstdDecompressSync',0]];
function once(b){for(const[f,skip]of WAYS){if(!zlib[f]||b.length-skip<64)continue;const x=b.subarray(skip);let r;try{r=zlib[f](x,LIMIT)}catch{continue}
  // everything must have been used: a short valid piece in front of something else is not an answer
  const used=r.engine?.bytesWritten??0;if(used<x.length-8||!r.buffer.length)continue;return r.buffer}return null}
// opens data that was packed up to three times. If the inside still looks like noise, it stays suspicious.
export function unpack(bytes){let b=Buffer.from(bytes.buffer??bytes,bytes.byteOffset??0,bytes.byteLength??bytes.length),got=null;for(let i=0;i<3;i++){const n=once(b);if(!n)break;got=b=n}return got&&uneven(got)?got:null}
export const fromText=(s,hex)=>hex?Buffer.from(s.slice(0,s.length&~1),'hex'):Buffer.from(s,/[-_]/.test(s)?'base64url':'base64');
