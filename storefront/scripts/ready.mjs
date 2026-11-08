import { existsSync, readFileSync, writeFileSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';
import { randomBytes } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import pg from 'pg';
import { localRoot } from '../lib/connection.mjs';

if (!process.env.DATABASE_URL) {
  const root = localRoot();
  const bin = join(root,'pgsql','bin');
  const data = join(root,'cluster18');
  const config = join(root,'connection.json');
  const port = 55438;
  function run(tool,args,options={}) {
    const r = spawnSync(join(bin,tool+'.exe'),args,{windowsHide:true,stdio:'inherit',...options});
    if (r.error || r.status !== 0) throw Error(tool+' failed. Verify the PostgreSQL installation and consult '+join(root,'postgres.log'));
  }
  if (!existsSync(join(bin,'pg_ctl.exe'))) throw Error('Install PostgreSQL binaries as described in db/README.md or set DATABASE_URL.');
  if (!existsSync(config)) {
    if (existsSync(data)) throw Error('Existing cluster has no matching connection settings. Recover the settings before continuing.');
    const password = randomBytes(32).toString('hex');
    const adminPassword = randomBytes(32).toString('hex');
    writeFileSync(config,JSON.stringify({url:'postgresql://bhavnaz_app:'+password+'@127.0.0.1:'+port+'/bhavnaz',adminPassword}),{flag:'wx',mode:0o600});
  }
  const settings = JSON.parse(readFileSync(config,'utf8'));
  if (!existsSync(join(data,'PG_VERSION'))) {
    if (settings.initialized || existsSync(data)) throw Error('Data directory is missing or incomplete. Recover the cluster or restore a backup.');
    const pwfile = join(root,'init-password-'+process.pid);
    writeFileSync(pwfile,settings.adminPassword+'\n',{flag:'wx',mode:0o600});
    try { run('initdb',['-D',data,'-U','postgres','--pwfile='+pwfile,'--auth=scram-sha-256','--encoding=UTF8','--locale=C']); }
    finally { unlinkSync(pwfile); }
  }
  const status = spawnSync(join(bin,'pg_ctl.exe'),['status','-D',data],{windowsHide:true,stdio:'ignore'});
  if (status.status !== 0) run('pg_ctl',['-D',data,'-l',join(root,'postgres.log'),'-o','-h 127.0.0.1 -p '+port,'-w','start']);
  if (!settings.initialized) {
    const admin = new pg.Client({user:'postgres',password:settings.adminPassword,host:'127.0.0.1',port,database:'postgres'});
    await admin.connect();
    try {
      if (!(await admin.query("SELECT 1 FROM pg_roles WHERE rolname='bhavnaz_app'")).rowCount) {
        const password = new URL(settings.url).password;
        if (!/^[a-f0-9]{64}$/.test(password)) throw Error('Invalid generated credential.');
        await admin.query("CREATE ROLE bhavnaz_app LOGIN CREATEDB PASSWORD '"+password+"'");
      }
      if (!(await admin.query("SELECT 1 FROM pg_database WHERE datname='bhavnaz'")).rowCount) await admin.query('CREATE DATABASE bhavnaz OWNER bhavnaz_app');
      const { renameSync } = await import('node:fs');
      writeFileSync(config+'.ready',JSON.stringify({...settings,initialized:true}),{mode:0o600});
      renameSync(config+'.ready',config);
    } finally { await admin.end(); }
  }
}
await import('./setup.mjs');

