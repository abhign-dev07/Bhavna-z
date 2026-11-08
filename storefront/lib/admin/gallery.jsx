'use client';
import {useState} from 'react';

export function GalleryEditor({images=[], captions={}}){
  const [rows,setRows]=useState(()=>images.map(src=>({key:src,src})));
  function move(index,step){
    const next=[...rows];
    [next[index],next[index+step]]=[next[index+step],next[index]];
    setRows(next);
  }
  return <fieldset className="gallery-editor">
    <legend>Additional product images</legend>
    <input type="hidden" name="gallery_original" value={JSON.stringify(images)}/>
    {rows.map(({key,src},index)=><div className="gallery-row" key={key}>
      <input type="hidden" name="gallery_order" value={key}/>
      {src?<img className="thumb" src={src} alt={'Saved photo '+(index+1)}/>:<label>Photo {index+1}<input type="file" required name={'file:'+key} accept="image/jpeg,image/png,image/webp"/></label>}
      <label>Caption for image {index+1} (optional)<input name={'caption:'+key} defaultValue={captions[src]||''} maxLength={180}/></label>
      <div className="gallery-tools"><button type="button" disabled={index===0} onClick={()=>move(index,-1)}>Move up</button>
      <button type="button" disabled={index===rows.length-1} onClick={()=>move(index,1)}>Move down</button>
      <button type="button" onClick={()=>setRows(rows.filter(row=>row.key!==key))}>Remove image</button></div>
    </div>)}
    <button type="button" onClick={()=>setRows([...rows,{key:crypto.randomUUID()}])}>+ Add Image</button>
    <small>JPEG, PNG or WebP. Up to 4 MB per photo and 25 MB per save. Save and continue adding photos for larger galleries.</small>
  </fieldset>;
}
