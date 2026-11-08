import assert from 'node:assert/strict';
import {spawn,spawnSync} from 'node:child_process';
import {mkdtemp,readFile,readdir,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {randomUUID} from 'node:crypto';
import {once} from 'node:events';
import pg from 'pg';
import {connectionString} from '../lib/connection.mjs';

if(process.env.DATABASE_URL)throw Error('Use the dedicated local development cluster for this drill.');
const dir=await mkdtemp(join(tmpdir(),'bhavnaz-auth-qa-'));
const admin=new pg.Client({connectionString:await connectionString()});
await admin.connect();
const db='bhavnaz_auth_test_'+randomUUID().replaceAll('-','');
const target=new URL(await connectionString());target.pathname='/'+db;
const origin='http://127.0.0.1:3087';
const env={...process.env,DATABASE_URL:target.href,AUTH_ORIGIN:origin,AUTH_DELIVERY:'local-inbox',BHAVNAZ_AUTH_DRILL:'1',LOCALAPPDATA:dir,GOOGLE_CLIENT_ID:'qa.apps.googleusercontent.com',GOOGLE_CLIENT_SECRET:'qa-only'};
let server,exited,production,productionExit,created=false;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function client(){
 const jar=new Map();
 const headers=()=>({cookie:[...jar].map(([k,v])=>k+'='+v).join('; ')});
 async function post(action,fields={}){
  const r=await fetch(origin+'/auth/'+action,{method:'POST',redirect:'manual',headers:{...headers(),origin},body:new URLSearchParams(fields)});
  assert.equal(r.status,303,action);
  for(const h of r.headers.getSetCookie()){const first=h.split(';')[0];const i=first.indexOf('=');jar.set(first.slice(0,i),first.slice(i+1))}
  return new URL(r.headers.get('location'));
 }
 const get=path=>fetch(origin+path,{headers:headers(),redirect:'manual'});
 return {post,get,jar};
}
async function code(target,purpose){
 const folder=join(dir,'Bhavnaz','auth-inbox');
 const messages=await Promise.all((await readdir(folder)).map(async file=>JSON.parse(await readFile(join(folder,file),'utf8'))));
 return messages.filter(m=>m.target===target&&m.purpose===purpose).sort((a,b)=>b.issued.localeCompare(a.issued))[0].code;
}
try{
 await admin.query('CREATE DATABASE '+db);created=true;
 const setup=spawnSync(process.execPath,['scripts/setup.mjs'],{env,stdio:'inherit'});
 assert.equal(setup.status,0);
 server=spawn(process.execPath,['node_modules/next/dist/bin/next','dev','--webpack','-H','127.0.0.1','-p','3087'],{env,windowsHide:true,stdio:'ignore'});
 exited=once(server,'exit');
 for(let i=0;i<80;i++){if(server.exitCode!==null)throw Error('QA port unavailable');try{if((await fetch(origin+'/login')).ok)break}catch{}await sleep(150)}
 const a=client(),b=client(),old=client();
 const email='customer@example.test',password='silk-thread-qa-256';
 assert.equal((await a.get('/account')).status,307);
 const csrf=await fetch(origin+'/auth/login',{method:'POST',headers:{origin:'http://elsewhere.test'},body:new URLSearchParams({})});assert.equal(csrf.status,403);
 assert.equal((await a.post('register',{email,name:'Test Customer',password})).pathname,'/verify');
 const firstCode=await code(email,'register');
 assert.equal((await a.post('verify',{code:firstCode==='000000'?'000001':'000000'})).pathname,'/verify');
 assert.equal((await a.post('verify',{code:firstCode})).pathname,'/account');
 assert.match(await (await a.get('/account')).text(),/Test Customer/);
 assert.equal((await a.post('verify',{code:firstCode})).pathname,'/verify');
 const address={street:'First sample lane',locality:'Pune',region:'Maharashtra',postal_code:'411001',country:'India'};
 await a.post('address',address);await a.post('address',{...address,street:'Replacement sample lane'});
 assert.match(await (await a.get('/account')).text(),/Replacement sample lane/);
 await a.post('name',{name:'Updated Customer'});assert.match(await (await a.get('/account')).text(),/Updated Customer/);
 await a.post('logout');assert.equal((await a.get('/account')).status,307);
 assert.equal((await a.post('login',{email,password:'wrong'})).pathname,'/login');
 assert.equal((await a.post('login',{email,password})).pathname,'/account');
 await old.post('login',{email,password});
 const updatedEmail='updated@example.test';
 await a.post('email',{email:updatedEmail});await a.post('verify',{code:await code(updatedEmail,'change-email')});
 assert.equal((await old.get('/account')).status,307);
 const phone='+12025550137';
 await a.post('mobile',{phone});await a.post('verify',{code:await code(phone,'change-phone')});
 await b.post('phone',{phone});assert.equal((await b.post('verify',{code:await code(phone,'phone')})).pathname,'/account');
 assert.match(await (await b.get('/account')).text(),/Replacement sample lane/);
 const stranger=client(),other='+12025550138';
 await stranger.post('phone',{phone:other});await stranger.post('verify',{code:await code(other,'phone')});
 assert.doesNotMatch(await (await stranger.get('/account')).text(),/Replacement sample lane/);
 await stranger.post('address',{...address,street:'Other customer lane',customer_id:'spoofed'});
 assert.doesNotMatch(await (await a.get('/account')).text(),/Other customer lane/);
 await a.post('logout');await a.post('forgot',{email:updatedEmail});
 const newPass='changed-cotton-password';
 assert.equal((await a.post('verify',{code:await code(updatedEmail,'reset'),password:newPass})).pathname,'/login');
 assert.equal((await b.get('/account')).status,307);
 assert.equal((await a.post('login',{email:updatedEmail,password})).pathname,'/login');
 assert.equal((await a.post('login',{email:updatedEmail,password:newPass})).pathname,'/account');
 const dbcheck=new pg.Client({connectionString:target.href});await dbcheck.connect();
 try{
   assert.equal((await dbcheck.query('SELECT count(*) FROM customer_addresses')).rows[0].count,'2');
   for(let i=0;i<5;i++)await b.post('phone',{phone:'+12025550139'});
   assert.match((await b.post('phone',{phone:'+12025550139'})).searchParams.get('message'),/Too many/);
   await b.post('phone',{phone:'+12025550140'});
   await dbcheck.query("UPDATE auth_challenges SET expires_at=now() WHERE target='+12025550140'");
   assert.equal((await b.post('verify',{code:await code('+12025550140','phone')})).pathname,'/verify');
 }finally{await dbcheck.end()}
 const prodOrigin='http://127.0.0.1:3088';
 const prodEnv={...env,AUTH_ORIGIN:prodOrigin,BHAVNAZ_AUTH_DRILL:'0',NODE_ENV:'production',GOOGLE_CLIENT_ID:'',GOOGLE_CLIENT_SECRET:''};
 production=spawn(process.execPath,['node_modules/next/dist/bin/next','start','-H','127.0.0.1','-p','3088'],{env:prodEnv,windowsHide:true,stdio:'ignore'});
 productionExit=once(production,'exit');
 for(let i=0;i<80;i++){if(production.exitCode!==null)throw Error('Production QA port unavailable');try{if((await fetch(prodOrigin+'/login')).ok)break}catch{}await sleep(150)}
 for(const path of ['/login','/register']){
   const html=await (await fetch(prodOrigin+path)).text();
   assert.match(html,/<button disabled="">Continue with Google<\/button>/);
 }
 const prodPost=(action,body,cookie='')=>fetch(prodOrigin+'/auth/'+action,{method:'POST',redirect:'manual',headers:{origin:prodOrigin,cookie},body:new URLSearchParams(body)});
 const blocked=await prodPost('phone',{phone:'+12025550142'});
 assert.match(blocked.headers.get('location'),/disabled/);
 await b.post('phone',{phone:'+12025550143'});
 const crossed=await prodPost('verify',{code:await code('+12025550143','phone')},'bhz_verify='+b.jar.get('bhz_verify'));
 assert.equal(new URL(crossed.headers.get('location')).pathname,'/verify');
 assert.ok(!crossed.headers.getSetCookie().some(value=>value.startsWith('bhz_session=')));
 const reader=spawnSync(process.execPath,['scripts/auth-inbox.mjs'],{env:prodEnv,encoding:'utf8'});
 assert.notEqual(reader.status,0);assert.equal(reader.stdout,'');
 console.log('PASS: production blocks local delivery, inbox reads and redemption of development codes. Google controls remain visible and disabled on both pages.');
 const g=await b.post('google');assert.equal(g.hostname,'accounts.google.com');assert.equal(g.searchParams.get('code_challenge_method'),'S256');
 const rejected=await b.get('/auth/google/callback?code=unused&state=bad');assert.match(rejected.headers.get('location'),/login/);
 console.log('PASS: registration, passwords, phone, recovery, sessions, profile verification, isolated address replacement, throttling, expiry, CSRF and Google OAuth start/state rejection.');
}finally{
 if(production&&production.exitCode===null){production.kill();await productionExit}
 if(server&&server.exitCode===null){server.kill();await exited}
 try{if(created)await admin.query('DROP DATABASE '+db+' WITH (FORCE)')}finally{await admin.end();await rm(dir,{recursive:true,force:true})}
}

