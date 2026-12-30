// Opens a file, a folder or a list of files for reading. Never writes, never follows links out of the folder.
import {openAsBlob} from 'node:fs';
import {lstat,readdir,realpath} from 'node:fs/promises';
import path from 'node:path';

export async function collect(target){
 const root=await realpath(target),top=path.basename(root),inputs=[],unread=[];
 async function visit(full,shown){
  let s;try{s=await lstat(full)}catch(e){unread.push({path:shown,why:reason(e)});return}
  if(s.isSymbolicLink())return;
  if(s.isDirectory()){
   let names;try{names=(await readdir(full)).sort()}catch(e){unread.push({path:shown,why:reason(e)});return}
   for(const n of names)await visit(path.join(full,n),shown+'/'+n)
  }else if(s.isFile()){
   if(!s.size)return;
   try{const blob=await openAsBlob(full);await blob.slice(0,1).arrayBuffer();inputs.push({path:shown,blob})}
   catch(e){unread.push({path:shown,why:reason(e)})}}}
 await visit(root,top);
 return{root,name:top,inputs,unread}}

const reason=e=>e.code==='EACCES'||e.code==='EPERM'||e.name==='NotReadableError'?'Your user account is not allowed to read this file.':'Could not be read: '+e.message;
