// The supplier’s own script that starts Sift decides what Sift may see and for whom it runs.
// Only facts about it are kept, never its code. "Near" means within the same part of the script: a large file holds
// many unrelated checks, and one of those must not be taken for a rule about Sift.
const NEAR=7000,near=(t,at,re)=>re.test(t.slice(Math.max(0,at-NEAR),at+NEAR));
export function starter(text,path=''){const at=text.search(/["'`]_setTrackerUrl["'`]/);if(at<0||/_trackPageview[\s\S]{0,400}beaconKey_|beaconKey_/.test(text))return null;
 const list=/["'`]_setRedactedQueryParams["'`]\s*,\s*(\[[^\]]*\]|[\w$]+)/.exec(text)?.[1]||'',own=list.startsWith('[')?list:list&&(new RegExp('(?:^|[^\\w$.])'+list.replace(/\$/g,'\\$')+'\\s*=\\s*(\\[[^\\]]*\\])').exec(text)?.[1]||''),hidden=(own.match(/["'`][\w$-]{1,60}["'`]/g)||[]).length;
 return{path,hidden,account:near(text,at,/["'`]_setUserId["'`]/),health:near(text,at,/hipaa_regulated/),
  title:near(text,at,/titleCarriesUserContent|["'`]_set(?:Page)?Title["'`]|redactTitle|document\.title\s*=/),staff:near(text,at,/@anthropic\.com\b|is_internal_org|isInternalUser|isEmployee/i),off:near(text,at,/kill_?switch/i)}}
export async function starters(inputs){const out=[];for(const i of inputs){if(i.blob.size>2e7)continue;const s=starter(await i.blob.text(),i.path.replace(/^Downloaded later\//,''));if(s&&!out.some(o=>JSON.stringify({...o,path:''})===JSON.stringify({...s,path:''})))out.push(s)}return out.slice(0,6)}
export const tells=s=>[
 s.hidden?`It hides ${s.hidden} kinds of typed text in page addresses, such as searches and prompts, before Sift sees them.`:'No list of words that are hidden in page addresses was found in this file. It can stand in another one.',
 s.title?'A rule about page titles that hold the user’s own words stands near it. Whether that rule keeps them away from Sift must be confirmed by a person.':'No rule about chat titles was found near it.',
 s.account?`It can pass the account number to Sift${s.health?', but not for health-care organisations':''}.`:'It does not pass an account number.',
 s.staff?'A check for the supplier’s own staff stands near it. Whether that check switches Sift off must be confirmed by a person.':'No exemption for the supplier’s own staff was found near it.'];
