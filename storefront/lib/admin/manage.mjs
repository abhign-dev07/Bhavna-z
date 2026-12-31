import {randomUUID} from 'node:crypto';
import {requireValue} from '../auth/core.mjs';
import {readGallery} from './gallery.mjs';
import {upload} from './uploads.mjs';
const check=requireValue;
function text(f,key,max=200,required=false){
 const value=f.get(key)??'';
 check(typeof value==='string' && value.trim().length<=max && (!required||value.trim()),'Check the '+key.replaceAll('_',' ')+' field.');
 return value.trim();
}
function integer(f,key,max=2147483647,optional=false){
 const raw=text(f,key);
 if(optional&&!raw)return null;
 const n=Number(raw);
 check(/^\d+$/.test(raw)&&Number.isSafeInteger(n)&&n<=max,'Enter a valid whole number for '+key+'.');return n;
}
function choice(f,key,values){const value=text(f,key);check(values.includes(value),'Choose a valid '+key+'.');return value}
function links(f,key){return [...new Set(f.getAll(key).map(String))]}
function destination(f){
 const path=text(f,'destination',512,true);
 check(path.startsWith('/')&&!path.startsWith('//')&&!/[\\\s\x00-\x1f]/.test(path),'Use a local page path such as /shop.');
 return path;
}
// Table and column identifiers below come exclusively from the server-side handlers.
async function save(db,table,id,values){
 const cols=Object.keys(values),params=Object.values(values);
 if(id){
   const result=await db.query('UPDATE '+table+' SET '+cols.map((c,i)=>c+'=$'+(i+1)).join(',')+' WHERE id=$'+(cols.length+1)+' RETURNING id',[...params,id]);
   check(result.rowCount,'This entry was removed. Reload the page.');return id;
 }
 return (await db.query('INSERT INTO '+table+' ('+cols.join(',')+') VALUES ('+params.map((_,i)=>'$'+(i+1)).join(',')+') RETURNING id',params)).rows[0].id;
}
const tables={products:'garments',categories:'categories',collections:'collections',banners:'banners',sections:'home_sections',promotions:'promotions'};
async function remove(db,type,id,f){
 check(f.get('confirm')==='yes','Confirm deletion first.');
 if(type==='inventory'){
   await db.query('DELETE FROM variants WHERE product=$1 AND size=$2 AND colour=$3',[id,text(f,'old_size'),text(f,'old_colour')]);return;
 }
 const table=tables[type];check(table&&id,'Unknown entry.');
 if(type==='collections')await db.query('UPDATE garments SET collections=array_remove(collections,(SELECT name FROM collections WHERE id=$1))',[id]);
 const result=await db.query('DELETE FROM '+table+' WHERE '+(type==='products'?'slug':'id')+'=$1',[id]);
 check(result.rowCount,'Entry already removed.');
}
async function product(db,id,f){
 const key=id||randomUUID();
 const {rows:[old]}=await db.query('SELECT * FROM garments WHERE slug=$1',[key]);
 check(!id||old,'Product no longer exists.');
 const image=await upload(db,f.get('image'))||old?.image;
 const published=f.has('visibility')?choice(f,'visibility',['publish','draft'])==='publish':f.has('published');
 check(!published||image,'Upload a primary image before publishing.');
 const chosen=links(f,'collections');
 const valid=await db.query('SELECT name FROM collections WHERE name=ANY($1)',[chosen]);check(valid.rowCount===chosen.length,'Unknown collection.');
 const gallery=await readGallery(db,f,old);
 const video=await upload(db,f.get('video'),true)||(f.has('remove_video')?null:old?.video);
 const name=text(f,'name',180,true),category=text(f,'category',180,true),amount=integer(f,'price');
 const categoryRow=(await db.query('SELECT enabled FROM categories WHERE name=$1',[category])).rows[0];
 check(categoryRow&&(categoryRow.enabled||old?.category===category),'Choose an enabled category.');
 check(amount>0,'Price must be greater than zero.');
 const values=[key,name,category,old?.colour||'',amount,text(f,'description',6000,true),chosen,integer(f,'display_order'),old?.is_sample||false,published,image,gallery.urls,video,text(f,'fabric',2000),text(f,'care',2000),text(f,'other_info',4000),JSON.stringify(gallery.captions)];
 await db.query(`INSERT INTO garments(slug,name,category,colour,price_rupees,description,collections,display_order,is_sample,published,image,gallery,video,fabric,care,other_info,gallery_captions)
 VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17) ON CONFLICT(slug) DO UPDATE SET
 name=excluded.name,category=excluded.category,price_rupees=excluded.price_rupees,description=excluded.description,collections=excluded.collections,display_order=excluded.display_order,published=excluded.published,image=excluded.image,gallery=excluded.gallery,video=excluded.video,fabric=excluded.fabric,care=excluded.care,other_info=excluded.other_info,gallery_captions=excluded.gallery_captions`,values);
}
async function taxonomy(db,table,id,f){
 const {rows:[old]}=id?await db.query('SELECT * FROM '+table+' WHERE id=$1',[id]):{rows:[]};
 const name=text(f,'name',180,true);
 const visibility=table==='categories'&&f.has('category_status')?{enabled:choice(f,'category_status',['enabled','disabled'])==='enabled'}:{};
 await save(db,table,id,{...visibility,name,description:text(f,'description',2000),image:await upload(db,f.get('image'))||(f.has('remove_image')?null:old?.image),display_order:integer(f,'display_order')});
 if(table==='collections'&&old&&old.name!==name)await db.query('UPDATE garments SET collections=array_replace(collections,$1,$2) WHERE $1=ANY(collections)',[old.name,name]);
}
export async function manage(db,type,f){
 if(type==='orders'){
  const id=String(f.get('id')||'').trim();
  const status=String(f.get('status')||'').trim();
  if(!['Placed','Confirmed','Shipped','Delivered','Cancelled'].includes(status))throw new InputError('Invalid order status.');
  await db.query('UPDATE orders SET status=$1, updated_at=now() WHERE id=$2',[status,id]);
  return;
 }
 await db.query('SELECT pg_advisory_xact_lock(54119924)');
 const id=text(f,'id');
 if(f.get('operation')==='delete')return remove(db,type,id,f);
 const enabled=f.has('enabled');
 switch(type){
 case 'products':return product(db,id,f);
 case 'categories':case 'collections':return taxonomy(db,type,id,f);
 case 'inventory':{
   const product=text(f,'product',180,true),size=text(f,'size',40,true),colour=text(f,'colour',80,true),stock=integer(f,'stock');
   if(id){
    const result=await db.query('UPDATE variants SET size=$1,colour=$2,stock=$3 WHERE product=$4 AND size=$5 AND colour=$6',[size,colour,stock,id,text(f,'old_size'),text(f,'old_colour')]);check(result.rowCount,'Variant no longer exists.');
   }else await db.query('INSERT INTO variants VALUES($1,$2,$3,$4)',[product,size,colour,stock]);
   return;
 }
 case 'banners':{
   const {rows:[old]}=id?await db.query('SELECT image FROM banners WHERE id=$1',[id]):{rows:[]};
   const image=await upload(db,f.get('image'))||old?.image;check(image,'Choose a banner image.');
   if(enabled)await db.query('UPDATE banners SET enabled=false WHERE enabled');
   await save(db,'banners',id,{heading:text(f,'heading',200,true),description:text(f,'description',2000),button:text(f,'button',100,true),destination:destination(f),image,enabled});return;
 }
 case 'sections':{
   const key=await save(db,'home_sections',id,{heading:text(f,'heading',200,true),description:text(f,'description',2000),display_order:integer(f,'display_order'),kind:choice(f,'kind',['products','custom']),enabled});
   await db.query('DELETE FROM section_products WHERE section_id=$1',[key]);
   await db.query('INSERT INTO section_products SELECT $1,unnest($2::text[])',[key,links(f,'products')]);return;
 }
 case 'promotions':{
   if(enabled)await db.query('UPDATE promotions SET enabled=false WHERE enabled');
   const starts=text(f,'starts')||null,ends=text(f,'ends')||null;
   check(!starts||!ends||starts<=ends,'End date must follow the start date.');
   await save(db,'promotions',id,{heading:text(f,'heading',200,true),description:text(f,'description',2000),percent:integer(f,'percent',100),eligible:choice(f,'eligible',['first','everyone']),scope:choice(f,'scope',['regular','custom','both']),starts,ends,enabled});return;
 }
 case 'settings':{
   const phone=text(f,'whatsapp_number').replace(/^\+/,''),handle=text(f,'instagram_handle').replace(/^@/,'');
   check(!phone||/^[1-9]\d{6,14}$/.test(phone),'Use an international WhatsApp number.');
   check(!handle||/^[A-Za-z0-9._]{1,30}$/.test(handle),'Use an Instagram handle.');
   await db.query('UPDATE storefront_settings SET whatsapp_number=$1,instagram_handle=$2,delivery_charge=$3,free_threshold=$4 WHERE singleton',[phone||null,handle||null,integer(f,'delivery_charge',2147483647,true),integer(f,'free_threshold',2147483647,true)]);
   for(const page of ['about','contact','faqs','policies','custom'])await db.query('INSERT INTO site_copy VALUES($1,$2) ON CONFLICT(page) DO UPDATE SET body=excluded.body',[page,text(f,page,10000)]);
   return;
 }
 default:check(false,'Unknown management section.');
 }
}
