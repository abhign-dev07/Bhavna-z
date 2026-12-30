import pg from 'pg';
import { connectionString, sslConfig } from './connection.mjs';

async function openPool() {
  const url = await connectionString();
  const pool = new pg.Pool({
    connectionString: url,
    ssl: sslConfig(url),
    connectionTimeoutMillis: 10000,
    idleTimeoutMillis: 30000,
    max: process.env.VERCEL ? 5 : 10,
  });
  pool.on('error', error => console.error('Idle PostgreSQL connection failed', error.code));
  return pool;
}
async function pool() {
  globalThis.bhavnazPool ??= openPool().catch(error => {
    delete globalThis.bhavnazPool;
    throw error;
  });
  return globalThis.bhavnazPool;
}
export async function query(sql, params = []) {
  return (await (await pool()).query(sql, params)).rows;
}
export async function transaction(work) {
  const client = await (await pool()).connect();
  try {
    await client.query('BEGIN');
    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch(error) {
    await client.query('ROLLBACK');
    throw error;
  } finally { client.release(); }
}