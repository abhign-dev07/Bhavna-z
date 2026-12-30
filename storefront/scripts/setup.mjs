import { readdir, readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import pg from 'pg';
import { connectionString, sslConfig } from '../lib/connection.mjs';
import { backup, ensureDailyLocalBackup } from './backup.mjs';

const url = await connectionString();
const client = new pg.Client({ connectionString: url, ssl: sslConfig(url), connectionTimeoutMillis: 10000 });
await client.connect();
try {
  await client.query('SELECT pg_advisory_lock(812377015)');
  const dir = new URL('../db/migrations/',import.meta.url);
  const files = (await readdir(dir)).filter(f=>/^\d{3}_[a-z_]+\.sql$/.test(f)).sort();
  const exists = (await client.query("SELECT to_regclass('public.schema_migrations') AS tbl")).rows[0].tbl;
  const applied = exists ? (await client.query('SELECT version, checksum FROM public.schema_migrations ORDER BY version')).rows : [];
  const pending = [];
  for (const [i,file] of files.entries()) {
    const sql = await readFile(new URL(file,dir),'utf8');
    const checksum = createHash('sha256').update(sql.replaceAll('\r\n','\n')).digest('hex');
    if (applied[i] && (applied[i].version !== file || applied[i].checksum !== checksum)) throw Error('Migration history differs at '+file);
    if (!applied[i]) pending.push({file,sql,checksum});
  }
  if (applied.length > files.length) throw Error('Database schema is newer than this application.');
  const populated = (await client.query("SELECT EXISTS(SELECT FROM pg_tables WHERE schemaname='public') AS value")).rows[0].value;
  if (!process.env.DATABASE_URL && pending.length && populated) await backup(url);
  await client.query('BEGIN');
  await client.query('CREATE TABLE IF NOT EXISTS public.schema_migrations(version text PRIMARY KEY, checksum text NOT NULL, applied_at timestamptz NOT NULL DEFAULT now())');
  for (const {file,sql,checksum} of pending) {
    await client.query(sql);
    if (!process.env.DATABASE_URL && file==='001_catalogue.sql') await client.query(await readFile(new URL('../db/sample.sql',import.meta.url),'utf8'));
    await client.query('INSERT INTO public.schema_migrations(version,checksum) VALUES ($1,$2)',[file,checksum]);
  }
  await client.query('COMMIT');
  if (!process.env.DATABASE_URL) await ensureDailyLocalBackup(url);
  console.log('PostgreSQL ready. Migrations applied:',pending.length);
} catch(error) {
  await client.query('ROLLBACK').catch(()=>{});
  throw error;
} finally { await client.end(); }


