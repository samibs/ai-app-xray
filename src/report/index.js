import {mkdir,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {compare} from '../compare.js';
import {safe,stamp} from '../store.js';
import {content} from './content.js';
import {html} from './html.js';
import {pdf} from './pdf.js';
import {workbook} from './workbook.js';

export async function write(dir,r,before,{makePdf=true,rec=null,about={}}={}){
 const change=before?compare(r,before):null,d=content(r,change,rec,about),folder=path.join(dir,`${safe(r.pkg?.name||r.source)}_${safe(r.pkg?.version||'unknown')}_${stamp(r.id)}`),f=n=>path.join(folder,n);
 await mkdir(folder,{recursive:true});await writeFile(f('report.html'),html(d));await writeFile(f('details.xlsx'),workbook(d));
 if(about.publish){await writeFile(f('report-public.html'),html(content(r,change,rec,{...about,public:true,classification:'Public'})));if(makePdf)await pdf(f('report-public.html'),f('report-public.pdf'))}
 return{folder,data:d,pdf:makePdf?await pdf(f('report.html'),f('report.pdf')):null}}
