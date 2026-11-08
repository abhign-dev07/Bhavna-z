import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

export function localRoot() {
  if (!process.env.LOCALAPPDATA) throw new Error('Configure DATABASE_URL to connect to PostgreSQL.');
  return join(process.env.LOCALAPPDATA, 'Bhavnaz');
}
export async function connectionString() {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  const settings = JSON.parse(await readFile(join(localRoot(), 'connection.json'), 'utf8'));
  return settings.url;
}
