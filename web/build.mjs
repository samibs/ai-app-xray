// Builds web/index.html from web/page.html and the program's own source, so that both always judge alike.
// Run: npm run page   (esbuild is fetched for this step only; the program itself needs no packages)
import {readFile,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url)),{build}=await import(process.env.ESBUILD?pathToFileURL(process.env.ESBUILD).href:'esbuild');
const out=await build({entryPoints:[path.join(here,'core.js')],bundle:true,write:false,format:'iife',globalName:'XR',target:'es2022',external:['node:*'],charset:'utf8',minifyWhitespace:true,minifySyntax:false,legalComments:'none'});
const core=out.outputFiles[0].text.replace(/<\/script/gi,'<\\/script'),page=await readFile(path.join(here,'page.html'),'utf8'),mark='/*CORE*/';
if(page.split(mark).length!==2)throw Error('page.html must hold /*CORE*/ once');
await writeFile(path.join(here,'index.html'),page.replace(mark,()=>core));console.log('web/index.html',Math.round((page.length+core.length)/1024)+' KB');
