import {requireValue} from '../auth/core.mjs';
export async function upload(db,file,video=false){
 if(!file?.size)return null;
 requireValue(file.size<=(video?16:4)*1024*1024,'Image limit is 4 MB; video limit is 16 MB.');
 const bytes=Buffer.from(await file.arrayBuffer());
 let mime;
 if(video && bytes.toString('ascii',4,8)==='ftyp')mime='video/mp4';
 if(!video){
   if(bytes.subarray(0,3).equals(Buffer.from([255,216,255])))mime='image/jpeg';
   if(bytes.subarray(0,8).toString('hex')==='89504e470d0a1a0a')mime='image/png';
   if(bytes.toString('ascii',0,4)==='RIFF'&&bytes.toString('ascii',8,12)==='WEBP')mime='image/webp';
 }
 requireValue(mime,'Upload a JPEG, PNG, WebP image or MP4 video.');
 const {rows:[media]}=await db.query('INSERT INTO shop_media(mime,bytes) VALUES($1,$2) RETURNING id',[mime,bytes]);
 return '/media/'+media.id;
}