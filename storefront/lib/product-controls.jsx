'use client';
import {useRef,useState} from 'react';
export function Photo({src,alt}){
 const dialog=useRef(null);
 return <div className="gallery"><button className="photo-button" aria-label={'Enlarge image of '+alt} onClick={()=>dialog.current.showModal()}><img src={src} alt={alt}/><span>Enlarge image ＋</span></button><dialog ref={dialog} aria-label={alt}><button autoFocus onClick={()=>dialog.current.close()}>Close ×</button><img src={src} alt={alt}/></dialog></div>;
}
export function VariantOptions({variants}){
 const [colour,setColour]=useState(variants[0]?.colour||'');
 const [size,setSize]=useState('');
 const choices=variants.filter(v=>v.colour===colour);
 const selected=choices.find(v=>v.size===size);
 return <div className="options">{variants.length>0?<><label>Colour <select value={colour} onChange={e=>{setColour(e.target.value);setSize('')}}>{[...new Set(variants.map(v=>v.colour))].map(c=><option key={c}>{c}</option>)}</select></label><fieldset><legend>Size</legend>{choices.map(v=><label key={v.size}><input type="radio" name="size" value={v.size} checked={v.size===size} onChange={()=>setSize(v.size)}/><span>{v.size}{v.available?'':' · Out of stock'}</span></label>)}</fieldset></>:<p>Out of stock</p>}
 {selected&&<p role="status">{selected.available?(selected.stock==null?'Available':selected.stock+' in stock'):'Out of stock'}</p>}
 <label className="quantity">Quantity <input type="number" min="1" defaultValue="1" disabled={!selected?.available}/></label><small>Ordering will open in a later milestone.</small><div className="actions"><button disabled>Add to cart</button><button disabled>Buy now</button></div></div>
}
