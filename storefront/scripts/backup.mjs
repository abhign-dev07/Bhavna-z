import { spawnSync } from 'node:child_process';
import { mkdir, readdir, link, mkdtemp, rm } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { localRoot } from '../lib/connection.mjs';

export function runPg(tool, url, args) {
  const u = new URL(url);
  const binary = process.env.PG_BIN || (process.platform === 'win32' ? join(localRoot(),'pgsql','bin') : '');
  const env = { ...process.env, PGDATABASE: decodeURIComponent(u.pathname.slice(1)), PGHOST: u.hostname, PGPORT: u.port || '5432',
    PGUSER: decodeURIComponent(u.username), PGPASSWORD: decodeURIComponent(u.password) };
  // Pass libpq connection options, including TLS settings, through its environment.
  for (const [key,value] of u.searchParams) {
    if (!['sslmode','sslrootcert','sslcert','sslkey','connect_timeout','application_name'].includes(key))
      throw new Error('Unsupported backup connection option: '+key);
    env['PG'+key.replaceAll('_','').toUpperCase()] = value;
  }
  const result = spawnSync(join(binary,tool), args, {env, stdio:'inherit', windowsHide:true});
  if (result.error || result.status !== 0) throw new Error(tool+' failed; check PostgreSQL tools, permissions and connection.');
}

export async function backup(url, destination) {
  const dir = resolve(destination || process.env.BHAVNAZ_BACKUP_DIR || join(localRoot(),'backups'));
  await mkdir(dir,{recursive:true});
  const temp = await mkdtemp(join(dir,'.writing-'));
  const staging = join(temp,'snapshot.dump');
  const file = join(dir,'bhavnaz-'+new Date().toISOString().replaceAll(':','-')+'-'+crypto.randomUUID().slice(0,8)+'.dump');
  try {
    runPg('pg_dump',url,['--format=custom','--no-owner','--no-acl','--file',staging]);
    runPg('pg_restore',url,['--list','--file',process.platform==='win32'?'NUL':'/dev/null',staging]);
    await link(staging,file);
    console.log('Backup created:',file);
    return file;
  } finally { await rm(temp,{recursive:true,force:true}); }
}


export async function ensureDailyLocalBackup(url) {
  const dir = resolve(process.env.BHAVNAZ_BACKUP_DIR || join(localRoot(),'backups'));
  await mkdir(dir,{recursive:true});
  const prefix = 'bhavnaz-'+new Date().toISOString().slice(0,10)+'T';
  const files = await readdir(dir);
  if (!files.some(name=>name.startsWith(prefix) && name.endsWith('.dump'))) await backup(url,dir);
}
