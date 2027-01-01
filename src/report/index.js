import {mkdir,readFile,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {compare} from '../compare.js';
import {safe,stamp} from '../store.js';
import {content} from './content.js';
import {html} from './html.js';
import {logo} from './brand.js';
import {pageNumbers} from './pages.js';
import {pdf} from './pdf.js';
import {workbook} from './workbook.js';

export async function write(dir,r,before,{makePdf=true,rec=null,about={}}={}){
 const change=before?compare(r,before):null,d=content(r,change,rec,about),folder=path.join(dir,`${safe(r.app==='chatgpt'?'ChatGPT':r.pkg?.name||r.source)}_${safe(r.pkg?.version||'unknown')}_${stamp(r.id)}`),f=n=>path.join(folder,n);
 const picture=logo(about.logo);
 // the first PDF shows on which page each part starts, the second has those numbers on its contents page
 const make=async(name,data)=>{data.logo=picture;const page=f(name+'.html'),out=f(name+'.pdf');await writeFile(page,html(data));if(!makePdf)return null;let result=await pdf(page,out);if(!result.ok)return result;const at=pageNumbers(await readFile(out));if(at.size){await writeFile(page,html(data,at));result=await pdf(page,out)}return result};
 await mkdir(folder,{recursive:true});await writeFile(f('details.xlsx'),workbook(d));
 if(about.publish)await make('report-public',content(r,change,rec,{...about,public:true,classification:'Public'}));
 return{folder,data:d,pdf:await make('report',d)}}
