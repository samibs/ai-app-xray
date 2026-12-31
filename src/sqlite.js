// Opens a small database of the built-in browser for reading. The original is never changed. When recent
// entries are still in a side file, both are copied to a private temporary folder, which is removed at the end.
import {chmod,copyFile,mkdtemp,rm,stat} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {pathToFileURL} from 'node:url';

export async function withTable(f,use){let DatabaseSync;try{({DatabaseSync}=await import('node:sqlite'))}catch{throw Error('needs a newer version of Node.js')}
 let size=0;try{size=(await stat(f+'-wal')).size}catch{}
 let dir='',db;try{if(size){dir=await mkdtemp(path.join(os.tmpdir(),'xray-'));const to=path.join(dir,'copy');for(const s of['','-wal']){await copyFile(f+s,to+s);await chmod(to+s,0o600)}db=new DatabaseSync(to)}else{const u=pathToFileURL(f);u.search='?immutable=1';db=new DatabaseSync(u,{readOnly:true})}
  return await use(db)}finally{try{db?.close()}catch{}if(dir)await rm(dir,{recursive:true,force:true})}}
