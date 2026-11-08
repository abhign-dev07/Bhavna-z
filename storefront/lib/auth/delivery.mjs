import {mkdir,writeFile,readdir,unlink,stat} from 'node:fs/promises';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';
import {localRoot} from '../connection.mjs';
import {InputError} from './core.mjs';

function assertPrivateInbox(){
 if(process.env.NODE_ENV!=='development'||process.env.AUTH_DELIVERY!=='local-inbox')throw new InputError('Local verification delivery is disabled in this environment.');
}
export function inboxDir(){assertPrivateInbox();return join(localRoot(),'auth-inbox')}
export async function recentMessages(){
 const dir=inboxDir();
 await mkdir(dir,{recursive:true,mode:0o700});
 const files=(await readdir(dir)).filter(name=>/^[a-f0-9-]{36}\.json$/.test(name));
 const recent=[];
 for(const name of files){
   const path=join(dir,name);
   try{
     if(Date.now()-(await stat(path)).mtimeMs>600000)await unlink(path);
     else recent.push(path);
   }catch(error){if(error.code!=='ENOENT')throw error}
 }
 return recent;
}
export async function deliver(message,origin){
 const host=new URL(origin).hostname;
 if(!['127.0.0.1','localhost'].includes(host)){
   throw new InputError('Verification delivery is awaiting provider configuration.');
 }
 await recentMessages();
 await writeFile(join(inboxDir(),randomUUID()+'.json'),JSON.stringify({...message,issued:new Date().toISOString()}),{mode:0o600,flag:'wx'});
}
