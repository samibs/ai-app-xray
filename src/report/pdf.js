// Prints the readable report to PDF with a browser that is already installed. Nothing is sent anywhere.
import {spawn} from 'node:child_process';
import {accessSync,constants,existsSync,mkdtempSync,rmSync,statSync} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {pathToFileURL} from 'node:url';

const NAMES={linux:['chromium','chromium-browser','google-chrome-stable','google-chrome','brave','brave-browser','microsoft-edge-stable','vivaldi-stable'],
 darwin:['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/Applications/Chromium.app/Contents/MacOS/Chromium','/Applications/Brave Browser.app/Contents/MacOS/Brave Browser','/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge'],
 win32:['Google/Chrome/Application/chrome.exe','Microsoft/Edge/Application/msedge.exe'].flatMap(p=>[process.env.PROGRAMFILES,process.env['PROGRAMFILES(X86)'],process.env.LOCALAPPDATA].filter(Boolean).map(d=>path.join(d,p)))};
const runs=f=>{try{accessSync(f,constants.X_OK);return statSync(f).isFile()}catch{return false}};
export function findBrowser(){
 if(process.env.XRAY_BROWSER)return runs(process.env.XRAY_BROWSER)?process.env.XRAY_BROWSER:null;
 for(const n of NAMES[process.platform]||[]){if(path.isAbsolute(n)){if(runs(n))return n;continue}
  for(const d of(process.env.PATH||'').split(path.delimiter))if(d&&runs(path.join(d,n)))return path.join(d,n)}
 return null}

export async function pdf(page,out){
 const browser=findBrowser();if(!browser)return{ok:false,why:'No Chrome, Chromium, Brave, Edge or Vivaldi was found to make the PDF. Open the web page version and print it, or set XRAY_BROWSER to the browser’s full path.'};
 const home=mkdtempSync(path.join(os.tmpdir(),'xray-pdf-'));
 try{return await new Promise(done=>{let err='',ended=false;const end=x=>{if(!ended){ended=true;clearTimeout(t);done(x)}};
  const p=spawn(browser,['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check','--disable-extensions','--disable-background-networking','--disable-component-update','--disable-sync','--metrics-recording-only','--user-data-dir='+home,'--no-pdf-header-footer','--print-to-pdf='+out,...(process.getuid?.()===0?['--no-sandbox']:[]),pathToFileURL(page).href],{stdio:['ignore','ignore','pipe']});
  const t=setTimeout(()=>{p.kill();end({ok:false,why:'The browser took longer than two minutes to make the PDF.'})},120000);
  p.stderr.on('data',d=>err=(err+d).slice(-600));p.on('error',e=>end({ok:false,why:'The browser could not be started: '+e.message}));
  p.on('close',()=>end(existsSync(out)&&statSync(out).size>1000?{ok:true}:{ok:false,why:'The browser did not make the PDF. It said: '+(err.trim().split('\n').pop()||'nothing')}))})}
 finally{try{rmSync(home,{recursive:true,force:true,maxRetries:3})}catch{}}}
