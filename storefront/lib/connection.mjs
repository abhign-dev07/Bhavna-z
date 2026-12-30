import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

export function sslConfig(url) {
  try {
    const parsed = new URL(url);
    const localHosts = new Set(['localhost', '127.0.0.1', '::1']);
    if (localHosts.has(parsed.hostname) && parsed.searchParams.get('sslmode') !== 'require') {
      return undefined;
    }
  } catch {
    // Fall through to SSL enabled for non-standard/remote URLs
  }
  return { rejectUnauthorized: false };
}

export function localRoot() {
  if (!process.env.LOCALAPPDATA) throw new Error('Configure DATABASE_URL to connect to PostgreSQL.');
  return join(process.env.LOCALAPPDATA, 'Bhavnaz');
}
export async function connectionString() {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  if (process.env.NODE_ENV === 'production') {
    throw new Error('DATABASE_URL is not configured. Set DATABASE_URL in your production environment.');
  }
  const configPath = join(localRoot(), 'connection.json');
  try {
    const settings = JSON.parse(await readFile(configPath, 'utf8'));
    if (!settings?.url) throw new Error('Missing "url" field in connection.json.');
    return settings.url;
  } catch (error) {
    throw new Error(`Unable to load local database configuration from ${configPath}: ${error.message}`);
  }
}
