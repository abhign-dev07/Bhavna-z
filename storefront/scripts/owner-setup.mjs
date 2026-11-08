import {readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {localRoot,connectionString} from '../lib/connection.mjs';
import {randomToken,hashPassword} from '../lib/auth/core.mjs';
import pg from 'pg';
if(process.env.DATABASE_URL)throw Error('Local owner setup requires the dedicated development cluster.');
const db=new pg.Client({connectionString:await connectionString()});
await db.connect();
try{
 if(!(await db.query('SELECT 1 FROM shop_owner')).rowCount){
   const file=join(localRoot(),'owner-login.txt');
   try{await writeFile(file,randomToken(),{flag:'wx',mode:0o600})}catch(e){if(e.code!=='EEXIST')throw e}
   const hash=await hashPassword((await readFile(file,'utf8')).trim());
   await db.query('INSERT INTO shop_owner VALUES(true,$1) ON CONFLICT DO NOTHING',[hash]);
 }
 console.log('Owner login ready. Private password file: '+join(localRoot(),'owner-login.txt'));
}finally{await db.end()}