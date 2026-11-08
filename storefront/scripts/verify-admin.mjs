import assert from 'node:assert/strict';
import {spawn,spawnSync} from 'node:child_process';
import {once} from 'node:events';
import {randomUUID} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import pg from 'pg';
import {connectionString} from '../lib/connection.mjs';
import {hashPassword,digest} from '../lib/auth/core.mjs';
if(process.env.DATABASE_URL)throw Error('Use the dedicated local cluster for the drill.');
const admin=new pg.Client({connectionString:await connectionString()});
await admin.connect();
const dbName='bhavnaz_owner_test_'+randomUUID().replaceAll('-','');
const url=new URL(await connectionString());url.pathname='/'+dbName;
const origin='http://127.0.0.1:3089';
const env={...process.env,DATABASE_URL:url.href,AUTH_ORIGIN:origin};
const db=new pg.Client({connectionString:url.href});
let server,exit,created=false;
const password=randomUUID();
let cookie='';
async function post(type,values={},auth=cookie){
 const f=new FormData();
 for(const [key,value] of Object.entries(values)){
  for(const item of Array.isArray(value)?value:[value])f.append(key,item);
 }
 return fetch(origin+'/admin/actions/'+type,{method:'POST',headers:{origin,cookie:auth},body:f,redirect:'manual'});
}
async function save(type,values){
 const r=await post(type,values);assert.equal(r.status,303,type);
 assert.equal(new URL(r.headers.get('location')).searchParams.get('message'),'Changes saved.',type);
}
async function html(path,auth=''){const r=await fetch(origin+path,{headers:{cookie:auth},redirect:'manual'});assert.equal(r.status,200,path);return r.text()}
async function row(sql,args=[]){return (await db.query(sql,args)).rows[0]}
async function remove(type,id,extra={}){await save(type,{id,operation:'delete',confirm:'yes',...extra})}
function start(){server=spawn(process.execPath,['node_modules/next/dist/bin/next','start','-H','127.0.0.1','-p','3089'],{env,windowsHide:true,stdio:'ignore'});exit=once(server,'exit')}
async function ready(){for(let i=0;i<120;i++){if(server.exitCode!==null)throw Error('QA port already occupied');try{if((await fetch(origin+'/admin/login')).ok)return}catch{}await new Promise(r=>setTimeout(r,150))}throw Error('Server readiness timeout')}
try{
 await admin.query('CREATE DATABASE '+dbName);created=true;
 assert.equal(spawnSync(process.execPath,['scripts/setup.mjs'],{env,stdio:'inherit'}).status,0);
 await db.connect();
 await db.query('INSERT INTO shop_owner VALUES(true,$1)',[await hashPassword(password)]);
 const customer=(await row("INSERT INTO customers(name,email) VALUES('Guest Test','test@example.test') RETURNING id")).id;
 const customerToken=randomUUID();
 await db.query("INSERT INTO customer_sessions VALUES($1,$2,'password',now()+interval '1 hour')",[digest(customerToken),customer]);
 start();await ready();
 for(const auth of ['', 'bhz_session='+customerToken,'bhz_owner_session='+customerToken]){
  assert.equal((await fetch(origin+'/admin/products',{headers:{cookie:auth},redirect:'manual'})).status,307);
  assert.equal((await post('settings',{},auth)).status,403);
 }
 const login=await post('login',{password});cookie=login.headers.getSetCookie()[0].split(';')[0];
 for(const tab of ['','/products','/categories','/collections','/inventory','/homepage','/promotions','/settings','/orders'])await html('/admin'+tab,cookie);
 const image=new Blob([await readFile('public/gul.jpg')],{type:'image/jpeg'});
 const group={name:'QA category',description:'Group description',display_order:'2',image};
 await save('categories',group);await save('collections',{...group,name:'QA collection'});
 const product={name:'QA silk',description:'Sample description',price:'1400',category:group.name,collections:'QA collection',display_order:'4',fabric:'Silk',care:'Dry clean',other_info:'Lined'};
 await save('products',{...product,image,gallery:image});
 const g=await row('SELECT * FROM garments');
 assert.equal((await fetch(origin+'/garments/'+g.slug)).status,404);
 assert.equal((await fetch(origin+g.image)).status,404);
 await save('products',{...product,id:g.slug,published:'on',price:'1500'});
 assert.match(await html('/shop?collection=QA%20collection'),/QA silk/);
 assert.equal((await fetch(origin+g.image)).status,200);
 const variant={product:g.slug,size:'S',colour:'Pink',stock:'17'};
 await save('inventory',variant);
 const guest=await html('/garments/'+g.slug);
 assert.match(guest,/Silk/);assert.ok(!guest.includes('\\"stock\\":17'));
 const customerView=await html('/garments/'+g.slug,'bhz_session='+customerToken);assert.ok(customerView.includes('\\"stock\\":17'));
 await save('inventory',{...variant,id:g.slug,old_size:'S',old_colour:'Pink',stock:'0'});assert.match(await html('/garments/'+g.slug),/Out of stock/);
 const category=await row('SELECT id FROM categories');
 await save('categories',{...group,id:category.id,category_status:'disabled'});
 assert.doesNotMatch(await html('/categories'),/<h2>QA category<\/h2>/);
 assert.doesNotMatch(await html('/shop?category=QA%20category'),/QA silk/);
 assert.match(await html('/shop?q=QA%20silk'),/Out of stock/);
 await save('categories',{...group,id:category.id,category_status:'enabled'});
 const blocked=await post('categories',{id:category.id,confirm:'yes',operation:'delete'});
 assert.match(new URL(blocked.headers.get('location')).searchParams.get('message'),/Reassign/);
 assert.ok(await row('SELECT slug FROM garments WHERE slug=$1',[g.slug]));
 const keys=[randomUUID(),randomUUID(),randomUUID()];
 const galleryForm={...product,id:g.slug,price:'1500',visibility:'publish',gallery_original:JSON.stringify(g.gallery),gallery_order:[...g.gallery,...keys]};
 keys.forEach((k,i)=>{galleryForm['file:'+k]=image;galleryForm['caption:'+k]='Test view '+i});
 const published=await post('products',galleryForm);
 assert.match(new URL(published.headers.get('location')).searchParams.get('message'),/Published/);
 const before=(await row('SELECT gallery FROM garments WHERE slug=$1',[g.slug])).gallery;
 assert.equal(before.length,4);
 const reordered=[before[3],before[0],before[2]];
 const edited={...product,id:g.slug,price:'1500',gallery_original:JSON.stringify(before),gallery_order:reordered,['caption:'+before[3]]:'Back view'};
 const hidden=await post('products',{...edited,visibility:'draft'});
 assert.match(new URL(hidden.headers.get('location')).searchParams.get('message'),/Draft saved/);
 assert.equal((await fetch(origin+'/garments/'+g.slug)).status,404);
 await post('products',{...edited,visibility:'publish',gallery_original:JSON.stringify(reordered)});
 assert.match(await html('/garments/'+g.slug),/Back view/);
 assert.deepEqual((await row('SELECT gallery FROM garments WHERE slug=$1',[g.slug])).gallery,reordered);
 await db.query("INSERT INTO garments(slug,name,category,colour,price_rupees,description,collections,display_order,is_sample,image) VALUES('gul','Gul Anarkali',$1,'Maroon',5400,'Sample','{}',9,true,'/gul.jpg')",[group.name]);
 await save('products',{...product,id:'gul',name:'Edited sample',published:'on'});
 assert.match(await html('/garments/gul'),/Edited sample/);
 await post('products',{...product,id:'gul',visibility:'draft'});
 assert.equal((await fetch(origin+'/garments/gul')).status,404);
 await remove('products','gul');assert.equal(await row("SELECT slug FROM garments WHERE slug='gul'"),undefined);
 assert.ok(await row('SELECT slug FROM garments WHERE slug=$1',[g.slug]));
 await save('categories',{...group,id:category.id,name:'New category'});
 const collection=await row("SELECT id FROM collections WHERE name='QA collection'");
 await save('collections',{...group,id:collection.id,name:'New group'});
 assert.equal((await row('SELECT category FROM garments')).category,'New category');
 assert.match(await html('/shop?collection=New%20group'),/QA silk/);
 await save('banners',{heading:'Owner banner',description:'Test description',button:'Browse',destination:'/shop',enabled:'on',image});
 await save('sections',{heading:'Owner section',description:'Chosen items',kind:'products',products:g.slug,display_order:'0',enabled:'on'});
 let home=await html('/');assert.match(home,/Owner banner/);assert.match(home,/Owner section/);assert.match(home,/QA silk/);
 const offer=await row('SELECT id FROM promotions');
 const params={heading:'Owner offer',percent:'12',description:'Test terms',eligible:'first',scope:'both',enabled:'on'};
 await save('promotions',{...params,id:offer.id});assert.match(await html('/garments/'+g.slug),/Owner offer/);
 await save('promotions',{...params,id:offer.id,starts:'2099-01-01'});assert.doesNotMatch(await html('/'),/Owner offer/);
 await remove('promotions',offer.id);assert.equal((await row('SELECT count(*) FROM promotions')).count,'0');
 await save('promotions',{...params,scope:'custom'});assert.match(await html('/custom'),/Owner offer/);assert.doesNotMatch(await html('/garments/'+g.slug),/Owner offer/);
 await save('settings',{whatsapp_number:'911234567890',instagram_handle:'qa_shop',delivery_charge:'50',free_threshold:'2000',about:'Owner story',custom:'Owner custom instructions',policies:'Owner policy'});
 assert.match(await html('/about'),/Owner story/);assert.match(await html('/custom'),/Owner custom instructions/);assert.match(await html('/policies'),/2000/);assert.match(await html('/contact'),/wa.me\/911234567890/);
 server.kill();await exit;start();await ready();
 assert.match(await html('/garments/'+g.slug),/Back view/);assert.deepEqual(Buffer.from(await (await fetch(origin+reordered[0])).arrayBuffer()),Buffer.from(await image.arrayBuffer()));
 assert.match(await html('/'),/Owner section/);assert.match(await html('/admin/products',cookie),/QA silk/);assert.match(await html('/shop?q=QA%20silk'),/1,500/);assert.deepEqual(Buffer.from(await (await fetch(origin+g.image)).arrayBuffer()),Buffer.from(await image.arrayBuffer()));
 assert.equal((await post('products',{id:g.slug,operation:'delete'})).status,303);assert.ok(await row('SELECT slug FROM garments'));
 await remove('inventory',g.slug,{old_size:'S',old_colour:'Pink'});
 await remove('products',g.slug);await remove('categories',category.id);await remove('collections',collection.id);
 await remove('sections',(await row("SELECT id FROM home_sections WHERE heading='Owner section'")).id);
 await remove('banners',(await row("SELECT id FROM banners WHERE heading='Owner banner'")).id);
 assert.doesNotMatch(await html('/'),/Owner (banner|section)/);
 await post('logout');assert.equal((await post('settings')).status,403);
 console.log('PASS: owner isolation, editors, storefront visibility, media, promotion scope and dates, restart persistence and confirmed deletes.');
}finally{
 if(server&&server.exitCode===null){server.kill();await exit}
 await db.end().catch(()=>{});if(created)await admin.query('DROP DATABASE '+dbName+' WITH (FORCE)');await admin.end();
}
