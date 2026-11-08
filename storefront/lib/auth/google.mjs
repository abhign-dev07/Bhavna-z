import {OAuth2Client} from 'google-auth-library';
import {NextResponse} from 'next/server';
import {transaction} from '../database.mjs';
import {randomToken,requireValue,cookieOptions,sessionKey,startSession} from './core.mjs';
const cookie='bhz_google_state';
export const googleReady=()=>Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
function client(origin){
  requireValue(googleReady(),'Google sign-in is awaiting configuration.');
  return new OAuth2Client(process.env.GOOGLE_CLIENT_ID,process.env.GOOGLE_CLIENT_SECRET,origin+'/auth/google/callback');
}
export async function beginGoogle(origin){
  const oauth=client(origin);
  const {codeVerifier,codeChallenge}=await oauth.generateCodeVerifierAsync();
  const nonce=randomToken(),state=randomToken();
  const url=oauth.generateAuthUrl({scope:['openid','email','profile'],state,nonce,code_challenge:codeChallenge,code_challenge_method:'S256'});
  const res=NextResponse.redirect(url,303);
  res.cookies.set(cookie,JSON.stringify({state,nonce,codeVerifier}),cookieOptions(origin,600));
  return res;
}
export async function finishGoogle(req,origin){
  const url=new URL(req.url), raw=req.cookies.get(cookie)?.value;
  requireValue(raw && url.searchParams.get('code'),'Google sign-in was cancelled or expired.');
  const saved=JSON.parse(raw);
  requireValue(saved.state===url.searchParams.get('state'),'Google sign-in expired. Please try again.');
  const oauth=client(origin);
  const {tokens}=await oauth.getToken({code:url.searchParams.get('code'),codeVerifier:saved.codeVerifier});
  const ticket=await oauth.verifyIdToken({idToken:tokens.id_token,audience:process.env.GOOGLE_CLIENT_ID});
  const p=ticket.getPayload();
  requireValue(p?.sub && p.nonce===saved.nonce && p.email_verified && p.email,'Google could not verify this identity.');
  const token=await transaction(async db=>{
    let {rows:[customer]}=await db.query('SELECT id FROM customers WHERE google_sub=$1',[p.sub]);
    if(!customer){
      // An email match alone must never link two independently created accounts.
      ({rows:[customer]}=await db.query('INSERT INTO customers(name,email,google_sub) VALUES($1,$2,$3) ON CONFLICT DO NOTHING RETURNING id',[(p.name||'').slice(0,120),p.email.toLowerCase(),p.sub]));
      requireValue(customer,'This email already has an account. Use its existing sign-in method.');
    }
    return startSession(db,customer.id,'google',req.cookies.get(sessionKey)?.value);
  });
  const res=NextResponse.redirect(origin+'/account',303);
  res.cookies.set(cookie,'',cookieOptions(origin,0));
  res.cookies.set(sessionKey,token,cookieOptions(origin,14*86400));
  res.headers.set('Cache-Control','no-store');
  return res;
}