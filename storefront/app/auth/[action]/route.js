import {NextResponse} from 'next/server';
import {query,transaction} from '../../../lib/database.mjs';
import {InputError,requireValue,emailOf,phoneOf,field,hashPassword,matches,session,startSession,sessionKey,challengeKey,cookieOptions,originFor,digest,limit} from '../../../lib/auth/core.mjs';
import {issue,redeem} from '../../../lib/auth/challenges.mjs';
import {beginGoogle} from '../../../lib/auth/google.mjs';
const pages={login:'/login',register:'/register',phone:'/phone',forgot:'/forgot',verify:'/verify',name:'/account',email:'/account',mobile:'/account',address:'/account',logout:'/login',google:'/login'};
export async function POST(req,{params}){
 const {action}=await params;
 if(!Object.hasOwn(pages,action))return new Response(null,{status:404});
 const origin=originFor(req);
 if(req.headers.get('origin')!==origin)return new Response('Origin check failed.',{status:403});
 if(Number(req.headers.get('content-length'))>10000)return new Response(null,{status:413});
 const form=await req.formData();
 const previous=req.cookies.get(sessionKey)?.value;
 const challenge=req.cookies.get(challengeKey)?.value;
 function result(page,message){
   const url=new URL(page,origin);
   if(message)url.searchParams.set('message',message);
   const res=NextResponse.redirect(url,303);
   res.headers.set('Cache-Control','no-store');return res;
 }
 async function challengeResponse(data){
   const token=await issue(data,origin);
   const res=result('/verify');
   res.cookies.set(challengeKey,token,cookieOptions(origin,600));return res;
 }
 try{
   if(['register','login','forgot','phone','verify','google'].includes(action))await limit('global-auth','store',500);
   if(action==='google')return await beginGoogle(origin);
   if(action==='logout'){
     if(previous)await query('DELETE FROM customer_sessions WHERE token_hash=$1',[digest(previous)]);
     const res=result('/login','You have signed out.');
     for(const key of [sessionKey,challengeKey,'bhz_google_state'])res.cookies.set(key,'',cookieOptions(origin,0));
     return res;
   }
   if(['login','register','forgot'].includes(action)){
     const email=emailOf(field(form,'email',254));
     await limit(action,email,action==='login'?10:4);
     const [customer]=await query('SELECT id,password_hash FROM customers WHERE email=$1',[email]);
     if(action==='register'){
       const name=field(form,'name');
       const hash=await hashPassword(form.get('password'));
       return await challengeResponse({purpose:'register',target:email,payload:{name,hash},send:!customer});
     }
     if(action==='forgot')return await challengeResponse({purpose:'reset',target:email,id:customer?.id,send:Boolean(customer?.password_hash)});
     requireValue(await matches(form.get('password'),customer?.password_hash),'Email or password is incorrect.');
     const token=await transaction(async db=>{
       const {rowCount}=await db.query('SELECT id FROM customers WHERE id=$1 AND password_hash=$2 AND email=$3 FOR UPDATE',[customer.id,customer.password_hash,email]);
       requireValue(rowCount,'Please sign in again.');
       return startSession(db,customer.id,'password',previous);
     });
     const res=result('/account');res.cookies.set(sessionKey,token,cookieOptions(origin,14*86400));return res;
   }
   if(action==='phone'){
     const phone=phoneOf(field(form,'phone'));
     await limit('sms',phone,4);
     return await challengeResponse({purpose:'phone',target:phone});
   }
   const current=await session(previous);
   if(action==='verify'){
     await limit('verify',challenge||'missing',10);
     const [pending]=challenge?await query('SELECT purpose FROM auth_challenges WHERE token_hash=$1 AND expires_at>now() AND attempts<5',[digest(challenge)]):[];
     requireValue(pending,'This request has expired. Start again.');
     const passwordHash=pending.purpose==='reset'?await hashPassword(form.get('password')):null;
     const outcome=await redeem({token:challenge,code:field(form,'code',6),passwordHash,current,previous});
     const res=result(outcome.page,outcome.message);
     res.cookies.set(challengeKey,'',cookieOptions(origin,0));
     if(outcome.session)res.cookies.set(sessionKey,outcome.session,cookieOptions(origin,14*86400));
     return res;
   }
   if(!current)return result('/login','Sign in to manage your account.');
   if(action==='name')await query('UPDATE customers SET name=$1 WHERE id=$2',[field(form,'name'),current.id]);
   if(action==='address'){
     const values=['street','locality','region','postal_code','country'].map(k=>field(form,k,k==='street'?240:100));
     await query(`INSERT INTO customer_addresses VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT(customer_id) DO UPDATE SET street=excluded.street,
       locality=excluded.locality,region=excluded.region,postal_code=excluded.postal_code,country=excluded.country`,[current.id,...values]);
   }
   if(action==='email'||action==='mobile'){
     const isEmail=action==='email';
     const target=isEmail?emailOf(field(form,'email',254)):phoneOf(field(form,'phone'));
     await limit('contact',current.id,6);await limit(isEmail?'change-email':'sms',target,4);
     return await challengeResponse({purpose:isEmail?'change-email':'change-phone',target,id:current.id});
   }
   return result('/account','Changes saved.');
 }catch(error){
   if(!(error instanceof InputError) && error.code!=='23505')console.error('Customer authentication operation failed',action,error.code||error.name);
   return result(pages[action],error instanceof InputError?error.message:error.code==='23505'?'That contact is already associated with an account.':'Unable to complete this request. Please try again.');
 }
}