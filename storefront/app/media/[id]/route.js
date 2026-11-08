import {query} from '../../../lib/database.mjs';
import {isOwner,ownerKey} from '../../../lib/admin/security.mjs';
export async function GET(req,{params}){
 const {id}=await params;
 if(!/^[a-f0-9-]{36}$/.test(id))return new Response(null,{status:404});
 const path='/media/'+id;
 const owner=await isOwner(req.cookies.get(ownerKey)?.value);
 const [row]=await query(`SELECT mime,bytes FROM shop_media WHERE id::text=$1 AND ($3 OR EXISTS (SELECT FROM garments WHERE published AND (image=$2 OR video=$2 OR $2=ANY(gallery))) OR EXISTS (SELECT FROM banners WHERE enabled AND image=$2) OR EXISTS (SELECT FROM collections WHERE image=$2) OR EXISTS (SELECT FROM categories WHERE image=$2))`,[id,path,owner]);
 return row?new Response(row.bytes,{headers:{'Content-Type':row.mime,'X-Content-Type-Options':'nosniff','Cache-Control':'private, no-store'}}):new Response(null,{status:404});
}