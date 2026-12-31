import {NextResponse} from 'next/server';
import {revalidatePath} from 'next/cache';
import {query,transaction} from '../../../../lib/database.mjs';
import {originFor,cookieOptions,randomToken,digest,matches,limit,InputError} from '../../../../lib/auth/core.mjs';
import {isOwner,ownerKey} from '../../../../lib/admin/security.mjs';
import {manage} from '../../../../lib/admin/manage.mjs';
export async function POST(req,{params}){
 const {type}=await params;
 let origin;
 try{
  origin=originFor(req);
 }catch(e){
  return new Response(e.message||'Authentication origin is not configured.',{status:500});
 }
 if(req.headers.get('origin')!==origin)return new Response('Origin check failed',{status:403});
 const token=req.cookies.get(ownerKey)?.value;
 if(type!=='login'&&!(await isOwner(token)))return new Response('Owner access required',{status:403});
 const dest={login:'login',logout:'login',products:'products',inventory:'inventory',categories:'categories',collections:'collections',sections:'homepage',banners:'homepage',promotions:'promotions',orders:'orders',settings:'settings'}[type];
 if(!dest)return new Response(null,{status:404});
 function back(message,path='/admin/'+dest){
   const url=new URL(path,origin);
   if(message)url.searchParams.set('message',message);
   return NextResponse.redirect(url,303);
 }
 try{
   if(Number(req.headers.get('content-length'))>26*1024*1024)return back('Upload limit is 25 MB per save.');
   const f=await req.formData();
   if(type==='login'){
     await limit('owner-login','owner',10);
     const [owner]=await query('SELECT password_hash FROM shop_owner WHERE singleton');
     if(!await matches(f.get('password'),owner?.password_hash))return back('Incorrect owner password.');
     const raw=randomToken();
     await query("INSERT INTO owner_sessions VALUES($1,now()+interval '8 hours')",[digest(raw)]);
     const res=back(null,'/admin');res.cookies.set(ownerKey,raw,cookieOptions(origin,28800));return res;
   }
   if(type==='logout'){
     await query('DELETE FROM owner_sessions WHERE token_hash=$1',[digest(token)]);
     const res=back('Signed out.');res.cookies.set(ownerKey,'',cookieOptions(origin,0));return res;
   }
   await transaction(db=>manage(db,type,f));revalidatePath('/','layout');if(type==='products'&&f.has('visibility'))return back(f.get('visibility')==='publish'?'Published. This product is visible in Shop All.':'Draft saved. Only the owner can see this product.');
   return back('Changes saved.');
 }catch(e){
   const messages={'23503':'This entry is in use or no longer available. Reassign its products first.','23505':'That name or size-colour combination already exists.','23514':'A value is outside its allowed range.','22007':'Enter a valid date.','22008':'Enter a valid date.'};
   if(!(e instanceof InputError)&&!messages[e.code])console.error('Owner operation failed',type,e.code||e.name);
   return back(e instanceof InputError?e.message:messages[e.code]||'Unable to save. Review the fields and retry.');
 }
}