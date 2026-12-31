'use client';
import {useRef,useState} from 'react';
import {useRouter} from 'next/navigation';
export function Photo({src,alt}){
 const dialog=useRef(null);
 return <div className="gallery"><button className="photo-button" aria-label={'Enlarge image of '+alt} onClick={()=>dialog.current.showModal()}><img src={src} alt={alt}/><span>Enlarge image ＋</span></button><dialog ref={dialog} aria-label={alt}><button autoFocus onClick={()=>dialog.current.close()}>Close ×</button><img src={src} alt={alt}/></dialog></div>;
}
export function VariantOptions({variants,slug}){
 const router=useRouter();
 const [colour,setColour]=useState(variants[0]?.colour||'');
 const [size,setSize]=useState('');
 const [qty,setQty]=useState(1);
 const [busy,setBusy]=useState(false);
 const [notice,setNotice]=useState('');
 const choices=variants.filter(v=>v.colour===colour);
 const selected=choices.find(v=>v.size===size);
 async function addToCart(){
  if(!selected||!selected.available){setNotice('Please select an available size and colour.');return;}
  setBusy(true);setNotice('');
  try{
   const res=await fetch('/api/cart',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({product:slug,size:selected.size,colour:selected.colour,quantity:qty})});
   const data=await res.json();
   if(!res.ok){setNotice(data.error||'Unable to add to cart.');return;}
   setNotice('Added to cart.');
   router.refresh();
  }catch{setNotice('Unable to add to cart.');}finally{setBusy(false);}
 }
 function buyNow(){
  if(!selected||!selected.available){setNotice('Please select an available size and colour.');return;}
  const params=new URLSearchParams({buyNow:`${slug}:${selected.size}:${selected.colour}:${qty}`});
  router.push('/checkout?'+params.toString());
 }
 return <div className="options">{variants.length>0?<><label>Colour <select value={colour} onChange={e=>{setColour(e.target.value);setSize('')}}>{[...new Set(variants.map(v=>v.colour))].map(c=><option key={c}>{c}</option>)}</select></label><fieldset><legend>Size</legend>{choices.map(v=><label key={v.size}><input type="radio" name="size" value={v.size} checked={v.size===size} onChange={()=>{setSize(v.size);setNotice('')}}/><span>{v.size}{v.available?'':' · Out of stock'}</span></label>)}</fieldset></>:<p>Out of stock</p>}
 {selected&&<p role="status">{selected.available?(selected.stock==null?'Available':selected.stock+' in stock'):'Out of stock'}</p>}
 <label className="quantity">Quantity <input type="number" min="1" max={selected?.stock||99} value={qty} onChange={e=>setQty(Math.max(1,Number(e.target.value)||1))} disabled={!selected?.available}/></label>{notice&&<p role="status">{notice}</p>}<div className="actions"><button type="button" onClick={addToCart} disabled={busy||!selected?.available}>{busy?'Adding…':'Add to cart'}</button><button type="button" onClick={buyNow} disabled={busy||!selected?.available}>Buy now</button></div></div>
}
