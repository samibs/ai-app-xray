// Finds on which page each part of a PDF starts, so that the contents page can show it. Chrome writes
// this information in plain text. If it cannot be read, the numbers are left out.
export function pageNumbers(pdf){const t=pdf.toString('latin1'),obj=new Map;for(const m of t.matchAll(/(?:^|\n)(\d+) 0 obj\n([\s\S]*?)\nendobj/g))obj.set(m[1],m[2]);
 const cat=[...obj.values()].find(o=>/\/Type \/Catalog/.test(o)),root=/\/Pages (\d+) 0 R/.exec(cat||'')?.[1],dests=/\/Dests (\d+) 0 R/.exec(cat||'')?.[1],order=new Map,out=new Map;if(!root||!dests)return out;
 const walk=(id,deep=0)=>{const o=obj.get(id)||'',k=/\/Kids \[([^\]]*)\]/.exec(o);if(k&&deep<50)for(const m of k[1].matchAll(/(\d+) 0 R/g))walk(m[1],deep+1);else order.set(id,order.size+1)};walk(root);
 for(const m of(obj.get(dests)||'').matchAll(/\/([^\s\[]+) \[(\d+) 0 R/g))if(order.has(m[2]))out.set(m[1].replace(/#([\da-f]{2})/gi,(_,h)=>String.fromCharCode(parseInt(h,16))),order.get(m[2]));
 return out}
