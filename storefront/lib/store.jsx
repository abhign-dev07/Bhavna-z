import { query } from './database.mjs';
export async function settings(){
 const [row]=await query('SELECT * FROM storefront_settings WHERE singleton');
 return row||{};
}
export async function activeOffer(){
 const [row]=await query("SELECT * FROM promotions WHERE enabled AND (starts IS NULL OR starts<=(now() AT TIME ZONE 'Asia/Kolkata')::date) AND (ends IS NULL OR ends>=(now() AT TIME ZONE 'Asia/Kolkata')::date)");
 return row;
}
export function Offer({offer}){
 if(!offer)return null;
 const scope={both:'regular and custom outfits',regular:'regular garments',custom:'custom outfits'}[offer.scope];
 return <aside className="offer"><Flower/><div><strong>{offer.heading} · {offer.percent}% off</strong><div>{offer.eligible==='first'?'First order only':'All customers'} · {scope}</div>{offer.description&&<small>{offer.description}</small>}</div></aside>;
}
export function Delivery({config}){
 return <p>{config.delivery_charge!=null?'Delivery charge: ₹'+config.delivery_charge+'. ':'Delivery charges depend on order value. '}{config.free_threshold!=null?'Free delivery above ₹'+config.free_threshold+'.':''}</p>;
}
export function WhatsApp({number,floating=false}){return number?<a className={floating?'floating':'text-link'} href={'https://wa.me/'+number}>WhatsApp enquiry ↗</a>:null}
export function Flower(){return <svg aria-hidden="true" viewBox="0 0 60 60" fill="none" stroke="currentColor" strokeWidth="1.25">{Array.from({length:8},(_,i)=><ellipse key={i} cx="30" cy="18" rx="5" ry="12" transform={'rotate('+45*i+' 30 30)'}/>)}<circle cx="30" cy="30" r="4"/></svg>}