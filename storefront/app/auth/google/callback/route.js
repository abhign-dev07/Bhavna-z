import {NextResponse} from 'next/server';
import {finishGoogle} from '../../../../lib/auth/google.mjs';
import {originFor,InputError,cookieOptions} from '../../../../lib/auth/core.mjs';
export async function GET(req){
 const origin=originFor(req);
 try{return await finishGoogle(req,origin)}
 catch(error){
   const url=new URL('/login',origin);
   url.searchParams.set('message',error instanceof InputError?error.message:'Google sign-in could not be completed. Please try again.');
   const response=NextResponse.redirect(url,303);
   response.cookies.set('bhz_google_state','',cookieOptions(origin,0));return response;
 }
}