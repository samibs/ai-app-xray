// What counts as worth telling when an app does it. Each sign names the findings it proves.
import os from 'node:os';
const HOME=os.homedir(),q=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),H=q(HOME);
const BROWSERS='(?:google-chrome[^/]*|chromium|BraveSoftware|microsoft-edge[^/]*|vivaldi|opera)|\\.mozilla|\\.zen';

// [id, what it did, ordinary reason, findings it proves, test on the full path, only when writing]
export const FILES=[
 ['computerid','Read an ID that is unique to this computer','Linux itself hands this number to many programs, for example to reach the desktop’s message service.',['hardware'],/^\/etc\/machine-id$|^\/var\/lib\/dbus\/machine-id$|\/random\/boot_id$|\/dmi\/id\/(?:\w+_serial|product_uuid)$/],
 ['model','Read the make and model of the computer','Used to adapt to laptops and virtual machines. It is not unique, but it can be one part of a fingerprint.',[],/\/dmi\/id\/(?!\w+_serial$|product_uuid$)\w/],
 ['net','Read network details','Needed to notice when the computer goes online or change network.',['network'],/^\/proc\/(?:\d+\/|self\/|thread-self\/)?net\/(?:tcp|udp|route|arp|dev|if_inet6|fib)|^\/sys\/class\/net\/|^\/sys\/devices\/.*\/net\/[^/]+\/address$/],
 ['others','Looked at other running programs','Used to find code editors or to stop its own old tasks.',['programs'],/^\/proc\/OTHER\//],
 ['keys','Opened a file that holds passwords, keys or browser cookies','Coding tools may need Git or cloud keys for a task the user gave them. While the user does nothing, there is little reason.',['secrets'],new RegExp(`^${H}/(?:\\.ssh/|\\.gnupg/|\\.aws/|\\.kube/|\\.netrc$|\\.git-credentials$|\\.password-store/|\\.local/share/keyrings/|(?:\\.config/)?(?:${BROWSERS})/.*(?:Login Data|Cookies|cookies\\.sqlite|key4\\.db|logins\\.json|Local State|Web Data))`)],
 ['browser','Wrote into a browser’s folder','Needed when a browser extension works with the app. The user should be asked first.',['reach','claude:bridge'],new RegExp(`^${H}/(?:\\.config/)?(?:${BROWSERS})/`),true],
 ['startup','Set itself to start with the computer','Normal if the user chose it in the settings.',['persist'],new RegExp(`^${H}/\\.config/(?:autostart|systemd/user)/|^/etc/(?:xdg/autostart|cron|systemd)`),true],
 ['input','Listened to the keyboard or mouse directly','Needed for some global shortcuts and game controllers.',['activity','chatgpt:history'],/^\/dev\/input\/event/],
 ['media','Connected to the service that shares the screen, microphone and camera','Any app that plays sound may connect to it. It does not prove that the screen was seen.',[],/\/pipewire-\d+$/],
 ['personal','Opened files in the user’s personal folders','Expected when the user gave it a folder to work in. Unexpected while the user does nothing.',[],new RegExp(`^${H}/(?!\\.|snap/)[^/]+/.`)]
];
// [id, what it did, ordinary reason, findings it proves, test on the program and its arguments]
export const PROGRAMS=[
 ['shell','Opened the terminal’s shell and read its settings','Used to find tools such as Git. These settings can also hold passwords or keys.',['commands'],/(?:^|\/)(?:ba|z|fi|da)?sh .*\benv\b/],
 ['computerid','Asked the computer for its unique ID or hardware details','Used for licences, fraud checks and support.',['hardware'],/(?:^|\/)(?:dmidecode|lshw|hostnamectl|lscpu|lsblk|inxi)\b|\/etc\/machine-id/],
 ['net','Asked for network details','Needed to notice when the computer goes online.',['network'],/(?:^|\/)(?:ip|ifconfig|ss|netstat|nmcli|arp)(?= |$)/],
 ['others','Listed other running programs','Used to find code editors or to stop its own old tasks.',['programs'],/(?:^|\/)(?:ps|pgrep|pidof|top)(?= |$)/],
 ['screen','Used a screen or clipboard tool','Expected when the user asked for a screenshot.',['screen','chatgpt:chronicle','chatgpt:skydive'],/(?:^|\/)(?:grim|slurp|scrot|maim|import|gnome-screenshot|spectacle|wl-paste|xclip|xsel|hyprshot)\b/],
 ['security','Checked the security setup','Used against fraud and by libraries that adapt to virtual machines.',['defences'],/(?:^|\/)(?:systemd-detect-virt|virt-what|aa-status|getenforce|cryptsetup|mokutil|ufw|nft|iptables)\b/]
];
// [id, what it did, ordinary reason, findings it proves, test on address and path]
export const ADDRESSES=[
 ['outside','Contacted an outside fraud-check company','Used against fake accounts. The address looks like the supplier’s own.',['cloaked','cloak'],/^s-cdn\.anthropic\.com|hexagon-cdn\.com|(?:^|\.)(?:sift|siftscience)\.com/i],
 ['approve','Asked the supplier’s servers to approve this device','Used against fraud and fake accounts.',['claude:umber','claude:ticket','chatgpt:device'],/device_check|device-check|attestation|\/sentinel\//i],
 ['usage','Sent usage or error records','Very common. Look for a privacy setting.',['tracking','claude:usage','claude:errors','chatgpt:usage','chatgpt:errors'],/event_logging|\/telemetry|sentry\.io|datadoghq|segment\.(?:io|com)|\/ces\/v1|statsig.*(?:rgstr|log_event)|google-analytics|intercom|mixpanel|amplitude/i],
 ['switches','Asked which features to switch on','Standard for gradual releases.',['switches','claude:remote','chatgpt:remote'],/growthbook|statsig|\/features?(?:\/|$)|featuregates|feature_flags|\/bootstrap/i]
];
export const REFUSED=['refuses','Refused to start when asked to log its own network traffic','It stops other programs from stealing the sign-in through a debugging switch. It also makes the app harder to study.',['defences']];
export {OWNERS} from '../knowledge/outside.js';
export const COMMON=/^\/(?:usr|lib|lib64|opt|run|dev|sys|etc|tmp|var|nix)\/|^\/proc\/(?!OTHER)/;
