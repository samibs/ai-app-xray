// Outside companies that apps commonly build in, and how to recognise them behind another address.
// [name, what it does, words in the name of a setting, its own addresses, kind]
export const SERVICES=[
 ['Sift','looks for fraud','sift',/(?:^|\.)(?:sift\.com|siftscience\.com|hexagon-cdn\.com)$/,'watch'],
 ['Segment','collects usage records','^segment',/(?:^|\.)segment\.(?:com|io)$/,'watch'],
 ['Datadog','collects errors and performance records','datadog|dd',/(?:^|\.)(?:datadoghq\.(?:com|eu)|browser-intake-[\w-]+\.com|ddog-gov\.com)$/,'watch'],
 ['Sentry','collects error reports','sentry',/(?:^|\.)sentry(?:-cdn)?\.(?:io|com)$/,'watch'],
 ['Amplitude','collects usage records','amplitude',/(?:^|\.)amplitude\.com$/,'watch'],
 ['Mixpanel','collects usage records','mixpanel',/(?:^|\.)(?:mixpanel|mxpnl)\.com$/,'watch'],
 ['PostHog','collects usage records','posthog',/(?:^|\.)posthog\.com$/,'watch'],
 ['RudderStack','collects usage records','rudder|rudderstack',/(?:^|\.)rudder(?:stack|labs)\.com$/,'watch'],
 ['Snowplow','collects usage records','snowplow',/(?:^|\.)snowplow(?:analytics)?\.(?:io|com)$/,'watch'],
 ['Hotjar','records how a page is used','hotjar',/(?:^|\.)hotjar\.(?:com|io)$/,'watch'],
 ['FullStory','records how a page is used','fullstory',/(?:^|\.)fullstory\.com$/,'watch'],
 ['LogRocket','records how a page is used','logrocket',/(?:^|\.)(?:logrocket|lr-ingest|lr-in(?:-prod)?)\.(?:io|com)$/,'watch'],
 ['Microsoft Clarity','records how a page is used','^clarity',/(?:^|\.)clarity\.ms$/,'watch'],
 ['Fingerprint','recognises devices','fingerprintjs|^fpjs',/(?:^|\.)(?:fpjs\.io|fpcdn\.io|fpjs\.sh|fingerprint\.com)$/,'watch'],
 ['Arkose Labs','checks for automated use','arkose|funcaptcha',/(?:^|\.)(?:arkoselabs|funcaptcha)\.com$/,'watch'],
 ['DataDome','checks for automated use','datadome',/(?:^|\.)datadome\.co$/,'watch'],
 ['HUMAN (PerimeterX)','checks for automated use','perimeterx|^px',/(?:^|\.)(?:perimeterx\.net|px-cdn\.net|px-cloud\.net)$/,'watch'],
 ['ThreatMetrix','looks for fraud','threatmetrix',/(?:^|\.)(?:threatmetrix\.com|online-metrix\.net)$/,'watch'],
 ['Forter','looks for fraud','forter',/(?:^|\.)forter\.com$/,'watch'],
 ['Signifyd','looks for fraud','signifyd',/(?:^|\.)signifyd\.com$/,'watch'],
 ['Braze','sends marketing messages','braze',/(?:^|\.)(?:braze\.(?:com|eu)|appboycdn\.com)$/,'watch'],
 ['AppsFlyer','measures advertising','appsflyer',/(?:^|\.)appsflyer\.com$/,'watch'],
 ['Google Analytics','collects usage records','googleanalytics|gtag',/(?:^|\.)(?:google-analytics|googletagmanager)\.com$/,'watch'],
 ['Statsig','switches features on and measures them','statsig',/(?:^|\.)(?:statsig(?:api)?\.(?:com|net)|featuregates\.org|featureassets\.org|prodregistryv2\.org)$/,'watch'],
 ['LaunchDarkly','switches features on','launchdarkly',/(?:^|\.)launchdarkly\.com$/,'watch'],
 ['New Relic','collects errors and performance records','relic',/(?:^|\.)(?:newrelic\.com|nr-data\.net)$/,'watch'],
 ['Dynatrace','records how an app or page is used','dynatrace',/(?:^|\.)(?:dynatrace(?:labs)?\.com|ruxit\.com)$/,'watch'],
 ['Adobe Analytics','collects usage records','omniture',/(?:^|\.)(?:omtrdc\.net|2o7\.net|adobedc\.net)$/,'watch'],
 ['Intercom','runs the help chat','intercom',/(?:^|\.)(?:intercom\.(?:io|com)|intercomcdn\.com)$/,'help'],
 ['hCaptcha','checks for automated use','hcaptcha',/(?:^|\.)hcaptcha\.com$/,'watch'],
 ['Cloudflare','receives reports about connections that failed','cloudflarenel',/(?:^|\.)nel\.cloudflare\.com$/,'help'],
 ['Atlassian Statuspage','shows the service status','statuspage',/(?:^|\.)(?:statuspage\.io|atlassian\.(?:com|net))$/,'help']];
// companies that only carry traffic for others; an address that leads to them says nothing about who receives the data
export const HOSTING=/(?:^|\.)(?:[\w-]*azurefd\.net|stspg-customer\.com|cloudflare(?:\.net|-dns\.com|\.com)|cdn\.cloudflare\.net|cloudfront\.net|amazonaws\.com|awsglobalaccelerator\.com|awsdns-\d+\.\w+|elasticbeanstalk\.com|fastly(?:lb)?\.net|akamai(?:edge|zed)?\.net|akadns\.net|edgekey\.net|edgesuite\.net|azure(?:edge|fd|websites|front)?\.(?:net|com)|trafficmanager\.net|windows\.net|googlehosted\.com|google\.com|googleusercontent\.com|googleapis\.com|vercel(?:-dns(?:-\d+)?)?\.(?:com|app)|netlify(?:global(?:cdn)?)?\.(?:app|com)|github\.io|herokudns\.com|fly\.dev|render\.com|webflow\.(?:com|io)|b-cdn\.net|impervadns\.net|incapdns\.net|gcdn\.co)$/;
// addresses that others have already followed to another company, with the source
export const KNOWN={'a-api.anthropic.com':{service:'Segment',leads:'',note:'The change notes inside the application say that it has not contacted this address since version 2.110.0. They were written for companies that run Claude on another supplier’s servers, so they may not cover every account.'},'s-cdn.anthropic.com':{service:'Sift',leads:'b-0.hexagon-cdn.com',on:'31 December 2026',source:['Pasquale Pillitteri on Claude and Sift','https://pasqualepillitteri.it/en/news/50976/claude-desktop-sends-your-account-id-to-sift-and-one-user'],
 note:'Anthropic names Sift in its public list of companies that process data for it, for fraud and abuse detection. The page about cookies lists Sift’s cookie as Anthropic’s own and does not name Sift. A researcher published a saved request of 11 September 2026 from a Mac that carried the title of a private chat, an account number and about 75 details of the computer. No message text was in it. On 31 December 2026 Anthropic said that it had sent titles of chats, projects and artifacts, and page addresses, to Sift by mistake since June 2024, and that this is being fixed.'}};
export const service=n=>SERVICES.find(s=>s[0]===n);
export const byHost=h=>SERVICES.find(s=>s[3].test(h));
const cut=s=>(s.match(/[A-Z]?[a-z]+|[A-Z]+(?![a-z])/g)||[]).map(x=>x.toLowerCase());
export const bySetting=s=>{const w=cut(s);return SERVICES.find(x=>x[2].split('|').some(k=>k[0]==='^'?w[0]===k.slice(1):w.includes(k)))};
// addresses that belong to the supplier itself
export const OWNERS={claude:/(?:^|\.)(?:anthropic\.com|claude\.ai|claude\.com|claudeusercontent\.com|claudemcpcontent\.com)$/,chatgpt:/(?:^|\.)(?:openai\.com|chatgpt\.com|oaistatic\.com|oaiusercontent\.com|openai\.org)$/,claudecode:/(?:^|\.)(?:anthropic\.com|claude\.ai|claude\.com|claudeusercontent\.com|claudemcpcontent\.com)$/,codex:/(?:^|\.)(?:openai\.com|chatgpt\.com|oaistatic\.com|oaiusercontent\.com|openai\.org)$/};
