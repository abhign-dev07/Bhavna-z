import {createHash,randomBytes,scrypt,timingSafeEqual} from 'node:crypto';
import {promisify} from 'node:util';
import {query} from '../database.mjs';
export const randomToken=()=>randomBytes(32).toString('base64url');
export const digest=value=>createHash('sha256').update(value).digest('hex');
export const sessionKey='bhz_session';
export const challengeKey='bhz_verify';
export class InputError extends Error {}
export function requireValue(test,message){if(!test)throw new InputError(message)}
export function emailOf(value){
  const email=value.trim().toLowerCase();
  requireValue(email.length<=254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email),'Enter a valid email address.');
  return email;
}
export function phoneOf(value){
  const phone=value.replace(/[\s()-]/g,'');
  requireValue(/^\+[1-9]\d{6,14}$/.test(phone),'Include the country code, for example +91 followed by your number.');
  return phone;
}
export function field(form,key,max=120){
  const value=form.get(key);
  requireValue(typeof value==='string' && value.trim().length>0 && value.trim().length<=max,'Check the required fields and their lengths.');
  return value.trim();
}
const derive=promisify(scrypt);
async function key(password,salt){return derive(password,salt,64,{N:131072,r:8,p:1,maxmem:192*1024*1024})}
export async function hashPassword(password){
  requireValue(typeof password==='string' && password.length>=12 && password.length<=128,'Use a password between 12 and 128 characters.');
  const salt=randomBytes(16).toString('hex');
  return salt+':'+(await key(password,salt)).toString('hex');
}
export async function matches(password,hash){
  if(typeof password!=='string'||password.length>128)return false;
  const [salt,expected]=(hash||('0'.repeat(32)+':'+'0'.repeat(128))).split(':');
  return timingSafeEqual(await key(password,salt),Buffer.from(expected,'hex')) && Boolean(hash);
}
export async function limit(action,subject,max){
  const rows=await query(`INSERT INTO auth_limits(bucket,hits,expires_at) VALUES($1,1,now()+interval '10 minutes')
    ON CONFLICT(bucket) DO UPDATE SET hits=CASE WHEN auth_limits.expires_at<=now() THEN 1 ELSE auth_limits.hits+1 END,
    expires_at=CASE WHEN auth_limits.expires_at<=now() THEN excluded.expires_at ELSE auth_limits.expires_at END RETURNING hits`,[digest(action+'|'+subject)]);
  requireValue(rows[0].hits<=max,'Too many attempts. Try again in ten minutes.');
}
export async function startSession(client,id,method,previous){
  if(previous)await client.query('DELETE FROM customer_sessions WHERE token_hash=$1',[digest(previous)]);
  const token=randomToken();
  await client.query("INSERT INTO customer_sessions VALUES ($1,$2,$3,now()+interval '14 days')",[digest(token),id,method]);
  return token;
}
export async function session(raw){
  if(!raw)return null;
  const [customer]=await query(`SELECT c.id,c.name,c.email,c.phone,s.method FROM customers c JOIN customer_sessions s ON c.id=s.customer_id
    WHERE s.token_hash=$1 AND s.expires_at>now()`,[digest(raw)]);
  return customer;
}
export function originFor(request){
  const url=new URL(request.url);
  const configured=process.env.AUTH_ORIGIN;
  if(configured)return new URL(configured).origin;
  const host=request.headers.get('x-forwarded-host')||request.headers.get('host')||url.host;
  if(process.env.VERCEL==='1'&&/^[a-z0-9-]+\.vercel\.app$/i.test(host))return 'https://'+host;
  requireValue(/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host),'Authentication origin is not configured.');
  return url.protocol+'//'+host;
}
export function cookieOptions(origin,maxAge){return {httpOnly:true,secure:origin.startsWith('https://'),sameSite:'lax',path:'/',maxAge}}
