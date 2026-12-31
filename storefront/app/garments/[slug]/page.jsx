import {notFound} from 'next/navigation';
import {cookies} from 'next/headers';
import {query} from '../../../lib/database.mjs';
import {session,sessionKey} from '../../../lib/auth/core.mjs';
import {price,Cards,categoryUrl} from '../../../lib/ui';
import {settings,activeOffer,Offer,Delivery,WhatsApp} from '../../../lib/store';
import {Photo,VariantOptions} from '../../../lib/product-controls';
export default async function Garment({params}){
 const {slug}=await params;
 const [g]=await query('SELECT * FROM public_catalogue WHERE slug=$1',[slug]);
 if(!g)notFound();
 const customer=await session((await cookies()).get(sessionKey)?.value);
 const [others,config,offer,variants]=await Promise.all([
 query('SELECT * FROM public_catalogue WHERE slug<>$1 AND (category=$2 OR collections && $3::text[]) ORDER BY display_order,slug LIMIT 3',[slug,g.category,g.collections]),
 settings(),activeOffer(),query('SELECT size,colour,stock>0 AS available,CASE WHEN $2::boolean THEN stock END AS stock FROM variants WHERE product=$1 ORDER BY colour, array_position(ARRAY[\'XS\',\'S\',\'M\',\'L\',\'XL\',\'XXL\'],size),size',[slug,Boolean(customer)])]);
 return <><section className="section product"><p className="crumb"><a href="/shop">Shop all</a> / {g.category_enabled?<a href={categoryUrl(g.category)}>{g.category}</a>:g.category} / {g.name}</p><div className="product-grid"><div><Photo src={g.image} alt={g.name}/>{g.gallery.map(src=><figure className="product-photo" key={src}><Photo src={src} alt={g.gallery_captions[src]||g.name+' detail'}/>{g.gallery_captions[src]&&<figcaption>{g.gallery_captions[src]}</figcaption>}</figure>)}{g.video&&<video controls preload="metadata" src={g.video} style={{width:'100%'}}/>}</div><div><p className="label">{g.category}{g.is_sample?' · Sample garment':''}</p><h1>{g.name}</h1><p className="price">{price(g.price_rupees)}</p><p>{g.description}</p>{offer?.scope!=='custom'&&<Offer offer={offer}/>}{!g.in_stock&&variants.length>0&&<p>Out of stock</p>}<VariantOptions variants={variants} slug={g.slug}/>{(g.fabric||g.care)&&<details><summary>Material & care</summary><p>{g.fabric} {g.care}</p></details>}{g.other_info&&<p>{g.other_info}</p>}<details><summary>Delivery & returns</summary><Delivery config={config}/><a href="/policies">Read the policy</a></details><details><summary>Reviews & ratings</summary><p>No customer reviews yet.</p></details></div></div></section>{others.length>0&&<section className="section related"><h2>Related garments</h2><Cards rows={others}/></section>}<WhatsApp number={config.whatsapp_number} floating/></>;
}