// What an application openly does, so that its job is not mistaken for something hidden.
// Three questions are asked about every finding: is it disclosed, is it under the user's control, is it concealed?

// Words in the application's own screen texts that describe a function. They work for any application.
export const SAYS={
commands:/\brun(?:s|ning)? (?:shell |terminal |any )?(?:commands?|code) (?:on|in|here|without|for)\b|\brun commands\b/i,
screen:/\b(?:see|capture|take|read|share|record|control)\w*\b.{0,30}\b(?:your screen|this screen|entire screen|screenshots?|your clipboard)\b|\bscreen recording permission/i,
activity:/shortcuts? from any app|quick (?:access|entry) shortcut|\bglobal (?:keyboard )?shortcut|\b(?:type|record)\w* what you type|\bvoice shortcut/i,
idle:/\b(?:see|check|measure|know|detect|tell|notice)s?\b.{0,40}\b(?:idle|inactive|away from (?:your|this|the) computer)\b/i,
secrets:/\b(?:import|copy|read|use)s?\b.{0,40}\b(?:cookies|saved (?:passwords?|logins?|sign-ins?)|ssh keys?|private key)\b/i,
persist:/\b(?:start|open|launch|run)s?\b.{0,30}\b(?:when you (?:log|sign) in|at login|on startup)\b/i,
reach:/\b(?:chrome|browser) extension\b/i,
programs:/\b(?:see|list|show|know)s?\b.{0,40}\b(?:which|installed|open|running) (?:apps|programs|applications)\b/i,
network:/\b(?:read|check|see|look)s?\b.{0,30}\b(?:your|local) network (?:details|settings|addresses|connections)\b/i,
door:/\b(?:accepts?|waits? for|allows?) (?:incoming )?connections from\b/i,
hardware:/\b(?:this|your) (?:device|machine|computer|mac|pc)(?:['’]s)? (?:unique )?(?:id|identifier|serial number)\b/i,
tracking:/\b(?:send|share|collect)\w*\b.{0,40}\b(?:usage|crash|diagnostic|analytics|error)\b.{0,20}\b(?:data|reports?|statistics|information)\b|\bhelp (?:us )?improve\b.{0,60}\b(?:data|usage)\b/i,
switches:/\b(?:turn|switch)\w* (?:features|functions) on or off (?:remotely|from our)/i,
remotectl:/\bfrom (?:your|another) (?:phone|device)|\bremote control\b/i,
history:/\bcomputer history\b/i,
chronicle:/\bchronicle\b/i,
skydive:/\bskydive\b|\bwatch(?:es)? your screen\b/i};
// Words that show the user has a say
export const CHOICE=/\b(?:allow|let|permission|approv\w+|turn (?:on|off)|enable|disable|don['’]t|ask(?:s|ing)? (?:you|first|before)|automatically (?:start|open)|settings|import)\b|\?$/i;

// What suppliers document. [how it was disclosed, what keeps it under control, does every user have that control, source, address]
const TELE='https://claude.com/docs/third-party/claude-desktop/telemetry',CU='https://support.claude.com/en/articles/14128542-let-claude-use-your-computer-in-cowork';
export const CHECKED='1 January 2027';
export const DOCS={
'claude:commands':['Anthropic documents that Claude edits files and runs commands on the computer.','In the Manual mode, Claude asks before it edits a file or runs a command. Other modes ask less often.',true,'Anthropic, Claude Desktop documentation','https://code.claude.com/docs/en/desktop'],
'claude:screen':['Anthropic documents that Claude can see and operate the applications on the screen.','The user approves each application, and computer use can be switched off in Settings.',true,'Anthropic, computer use',CU],
'claude:programs':['Anthropic documents that computer use shows Claude which applications are installed or open.','This stops when computer use is switched off in Settings.',true,'Anthropic, computer use',CU],
'claude:bridge':['Anthropic documents a browser extension that works with the desktop application. In April 2026 a researcher reported that the application added its file to several browsers without asking.','The connection itself is switched on or off under Connectors in Settings. No switch for adding the file was found.',false,'Anthropic, Claude in Chrome','https://support.claude.com/en/articles/12012173-get-started-with-claude-in-chrome'],
'claude:reach':['Anthropic documents a browser extension that works with the desktop application.','The connection is switched on or off under Connectors in Settings.',true,'Anthropic, Claude in Chrome','https://support.claude.com/en/articles/12012173-get-started-with-claude-in-chrome'],
'claude:hardware':['Anthropic’s privacy policy says, in general terms, that it collects device identifiers. It does not say which ones the desktop application reads.','The policy names no way to refuse this.',false,'Anthropic, privacy policy','https://www.anthropic.com/legal/privacy'],
'claude:installid':['Anthropic’s privacy policy says, in general terms, that it collects device identifiers. This number is not named.','The policy names no way to refuse this.',false,'Anthropic, privacy policy','https://www.anthropic.com/legal/privacy'],
'claude:network':['Anthropic’s privacy policy says, in general terms, that it collects connection information. It does not say what the desktop application reads.','The policy names no way to refuse this.',false,'Anthropic, privacy policy','https://www.anthropic.com/legal/privacy'],
'claude:tracking':['Anthropic documents usage records and error reports in its guide for companies.','The documented switches are for managed installations. No switch for personal accounts was found on that page.',false,'Anthropic, telemetry',TELE],
'claudecode:commands':['Anthropic documents that Claude Code edits files and runs commands.','Permission rules decide when it must ask first.',true,'Anthropic, permissions','https://code.claude.com/docs/en/permissions'],
'claudecode:tracking':['Anthropic documents usage records, sent to itself and to an outside logging service, and error reports to an outside service. It names neither company on that page.','Setting DISABLE_TELEMETRY=1 and DISABLE_ERROR_REPORTING=1 switches them off.',true,'Anthropic, data use','https://code.claude.com/docs/en/data-usage'],
'claudecode:switches':['Anthropic documents that Claude Code asks which features are switched on.','Setting DISABLE_TELEMETRY=1 stops this. Some functions then become unavailable.',true,'Anthropic, data use','https://code.claude.com/docs/en/data-usage'],
'claudecode:share':['Anthropic documents this question and what is uploaded.','Nothing is uploaded unless the user chooses Yes, and the question can be switched off.',true,'Anthropic, data use','https://code.claude.com/docs/en/data-usage'],
'claudecode:reach':['Anthropic documents a browser extension that works with Claude.','The user installs the extension.',true,'Anthropic, Claude in Chrome','https://support.claude.com/en/articles/12012173-get-started-with-claude-in-chrome'],
'claudecode:hardware':['Anthropic’s privacy policy says, in general terms, that it collects device identifiers. It does not say which ones Claude Code reads.','The policy names no way to refuse this.',false,'Anthropic, privacy policy','https://www.anthropic.com/legal/privacy'],
'codex:commands':['OpenAI documents that the coding assistant runs commands.','An approval setting decides when it must ask first.',true,'OpenAI, configuration reference','https://developers.openai.com/codex/config-reference'],
'codex:tracking':['OpenAI documents usage records for the coding assistant.','They can be switched off in the configuration file with “analytics” set to “enabled = false”.',true,'OpenAI, configuration reference','https://developers.openai.com/codex/config-reference'],
'codex:remotectl':['OpenAI documents that another device can control this one.','The device must allow it in Settings, and each device is paired with a code.',true,'OpenAI, using Codex','https://help.openai.com/en/articles/11369540-using-codex-with-your-chatgpt-plan'],
'codex:hardware':['OpenAI’s privacy policy says, in general terms, that it collects device identifiers. It does not say which ones this program reads.','No way to refuse this was found.',false,'OpenAI, privacy policy','https://openai.com/policies/row-privacy-policy/'],
'chatgpt:commands':['OpenAI documents that the coding assistant runs commands.','An approval setting decides when it must ask first.',true,'OpenAI, configuration reference','https://developers.openai.com/codex/config-reference'],
'chatgpt:screen':['OpenAI documents that ChatGPT can see and operate applications.','ChatGPT asks for permission before it uses an application.',true,'OpenAI, Computer Use','https://learn.chatgpt.com/docs/computer-use'],
'chatgpt:reach':['OpenAI documents a Chrome extension that lets the coding assistant work with websites.','Administrators can switch it off for an organisation. No switch for a personal account was found on that page.',false,'OpenAI, browser and computer use','https://help.openai.com/en/articles/20001510-manage-browser-and-computer-use-in-your-enterprise-workspace'],
'chatgpt:remotectl':['OpenAI documents that another device can control this one.','The device must allow it in Settings, and each device is paired with a code.',true,'OpenAI, using Codex','https://help.openai.com/en/articles/11369540-using-codex-with-your-chatgpt-plan'],
'chatgpt:history':['OpenAI documents Computer History, for Mac only.','It is off until the user switches it on.',true,'OpenAI, Computer History','https://learn.chatgpt.com/docs/customization/computer-history'],
'chatgpt:chronicle':['OpenAI announced Chronicle as an optional preview, for Mac only.','It is off until the user switches it on.',true,'9to5Mac on Chronicle','https://9to5mac.com/2026/04/20/codex-for-mac-gains-chronicle-for-enhancing-context-using-recent-screen-content/'],
'chatgpt:hardware':['OpenAI’s privacy policy says, in general terms, that it collects device identifiers. It does not say which ones the desktop application reads.','No way to refuse this was found.',false,'OpenAI, privacy policy','https://openai.com/policies/row-privacy-policy/'],
'chatgpt:tracking':['OpenAI documents usage records for the coding assistant.','They can be switched off in its configuration file. The page does not say whether this covers the rest of the application.',false,'OpenAI, advanced configuration','https://developers.openai.com/codex/config-advanced']};

// Parts that nearly every modern application is built from. They are not functions, so there is nothing to disclose.
export const PARTS={
wasm:'A common way to build fast parts of an application.',
wasmx:'A common way to build fast parts of an application. Its name does not say which library it is.',
native:'Desktop applications need such parts for windows, shortcuts and notifications.',
credit:'This concerns licence notices, not behaviour.',
odd:'A private file format. It is not scrambled, so it is not a sign of hiding.'};
// The same subject under another name
export const SUBJECT={'claudecode:usage':'tracking','claudecode:errors':'tracking','claudecode:remote':'switches','claudecode:bridge':'reach','claudecode:share':'share','claudecode:mood':'mood','claudecode:hush':'hush','codex:diffs':'diffs','codex:usage':'tracking','codex:errors':'tracking','codex:remote':'switches','codex:remotectl':'remotectl','claude:summit':'summit','chatgpt:diffs':'diffs','chatgpt:diffcopies':'diffcopies','claude:umber':'known','claude:bridge':'reach','claude:usage':'tracking','claude:errors':'tracking','claude:remote':'switches','chatgpt:usage':'tracking','chatgpt:errors':'tracking','chatgpt:remote':'switches','chatgpt:remotectl':'remotectl','chatgpt:history':'history','chatgpt:chronicle':'chronicle','chatgpt:skydive':'skydive'};
