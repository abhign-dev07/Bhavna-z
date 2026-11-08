import { resolve } from 'node:path';
import { access } from 'node:fs/promises';
import pg from 'pg';
import { connectionString } from '../lib/connection.mjs';
import { backup, runPg } from './backup.mjs';

const [action,file] = process.argv.slice(2);
const source = await connectionString();
if(action === 'backup') await backup(source,file);
else if(action === 'restore' && file) {
  await access(file);
  const db = 'bhavnaz_restore_'+crypto.randomUUID().replaceAll('-','');
  const admin = new pg.Client({connectionString:source});
  await admin.connect();
  try {
    await admin.query('CREATE DATABASE '+db+' TEMPLATE template0');
    const target = new URL(source);
    target.pathname = '/'+db;
    try {
      runPg('pg_restore',target.href,['--dbname',db,'--single-transaction','--exit-on-error','--no-owner','--no-acl',resolve(file)]);
    } catch(error) {
      await admin.query('DROP DATABASE '+db);
      throw error;
    }
    console.log('Restored into separate database:',db);
  } finally { await admin.end(); }
} else throw Error('Use db:backup [directory] or db:restore <dump-file>.');
