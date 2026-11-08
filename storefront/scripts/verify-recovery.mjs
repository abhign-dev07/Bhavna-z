import { strict as assert } from 'node:assert';
import { randomUUID } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import pg from 'pg';
import { localRoot, connectionString } from '../lib/connection.mjs';
import { backup } from './backup.mjs';

if (process.env.DATABASE_URL || process.argv[2] !== '--restart-local') throw Error('This drill requires the dedicated local cluster and explicit --restart-local.');
const url = await connectionString();
const probe = 'recovery_probe_'+randomUUID().replaceAll('-','');
const marker = randomUUID();
async function withDb(connection, fn) {
  const db = new pg.Client({connectionString:connection});
  await db.connect();
  try { return await fn(db); } finally { await db.end(); }
}
function run(program,args,options={}) {
  const r=spawnSync(program,args,{encoding:'utf8',windowsHide:true,...options});
  if(r.status!==0) throw Error(program+' failed: '+(r.stderr||r.error||r.status));
  return r.stdout;
}
let restored;
try {
  await withDb(url,async db=>{
    await db.query('CREATE TABLE '+probe+'(marker uuid PRIMARY KEY)');
    await db.query('INSERT INTO '+probe+' VALUES ($1)',[marker]);
  });
  const file=await backup(url,join(localRoot(),'recovery-drills'));
  const root=localRoot();
  run(join(root,'pgsql/bin/pg_ctl.exe'),['restart','-w','-D',join(root,'cluster18'),'-l',join(root,'postgres.log')],{stdio:'ignore'});
  const verify = async db=>{
    assert.equal((await db.query('SELECT marker FROM '+probe)).rows[0].marker,marker);
    assert.ok((await db.query('SELECT version FROM schema_migrations')).rowCount);
  };
  await withDb(url,verify);
  const output=run(process.execPath,['scripts/recovery.mjs','restore',file]);
  restored=output.match(/Restored into separate database: (bhavnaz_restore_[0-9a-f]{32})/)[1];
  const target=new URL(url);target.pathname='/'+restored;
  await withDb(target.href,verify);
  const migrated=run(process.execPath,['scripts/setup.mjs'],{env:{...process.env,DATABASE_URL:target.href}});
  assert.match(migrated,/Migrations applied: 0/);
  await withDb(target.href,db=>db.query("UPDATE schema_migrations SET checksum='test-drift' WHERE version='001_catalogue.sql'"));
  const drift=spawnSync(process.execPath,['scripts/setup.mjs'],{encoding:'utf8',env:{...process.env,DATABASE_URL:target.href}});
  assert.notEqual(drift.status,0); assert.match(drift.stderr,/Migration history differs/);
  console.log('PASS: committed record survived database restart and fresh-database restore; migration replay and drift protection verified.');
} finally {
  await withDb(url,async db=>{
    await db.query('DROP TABLE IF EXISTS '+probe);
    if(restored) await db.query('DROP DATABASE '+restored);
  });
}

