import {requireValue} from '../auth/core.mjs';
import {upload} from './uploads.mjs';

export async function readGallery(db,form,old){
  const previous=old?.gallery||[];
  const captions={...old?.gallery_captions};
  let urls=[];
  if(form.has('gallery_original')){
    requireValue(form.get('gallery_original')===JSON.stringify(previous),'Gallery changed since you opened it. Reload the product before saving.');
    const keys=form.getAll('gallery_order');
    requireValue(new Set(keys).size===keys.length,'Gallery contains a duplicate entry.');
    for(const key of keys){
      let url=key;
      if(!previous.includes(key)){
        requireValue(typeof key==='string' && /^[a-f0-9-]{36}$/i.test(key),'Invalid photo selection.');
        url=await upload(db,form.get('file:'+key));
        requireValue(url,'Choose a photo for each new image slot.');
      }
      const caption=form.get('caption:'+key)||'';
      requireValue(typeof caption==='string'&&caption.length<=180,'Keep each caption within 180 characters.');
      urls.push(url);captions[url]=caption.trim();
    }
  }else{
    urls=previous.filter(url=>!form.getAll('remove_gallery').includes(url));
    for(const file of form.getAll('gallery')){
      const url=await upload(db,file);
      if(url)urls.push(url);
    }
  }
  return {urls,captions:Object.fromEntries(urls.filter(url=>captions[url]).map(url=>[url,captions[url]]))};
}
