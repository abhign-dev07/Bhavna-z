import {notFound} from 'next/navigation';
import {query} from '../../lib/database.mjs';
import {collectionUrl,categoryUrl} from '../../lib/ui';
import {settings,WhatsApp,Offer,activeOffer,Delivery} from '../../lib/store';
const titles={categories:'Categories',collections:'Collections',custom:'Custom outfits',about:'About Bhavna’z',contact:'Contact us',faqs:'Frequently asked questions',policies:'Shipping, cancellations & returns'};
const questions=[
 ['Can I browse without an account?','Yes. Browse garments, collections and product details as a guest. An account is required to purchase or submit a custom request.'],
 ['How do custom outfits work?','Share your design, measurements and references. Bhavna’z reviews the request and agrees a quotation with you over WhatsApp.'],
 ['How does cash on delivery work?','Confirm the order with Bhavna’z over WhatsApp. Custom outfits also require an advance payment.'],
 ['How do I report a problem?','Report damaged, defective or incorrect items through WhatsApp within three days of delivery.']
];
export async function generateMetadata({params}){return {title:titles[(await params).guide]||'Page unavailable'}}
export default async function Guide({params}){
 const {guide}=await params;
 if(!Object.hasOwn(titles,guide))notFound();
 if(['categories','collections'].includes(guide)){
   const rows=await query('SELECT slug,name,image,category,collections FROM garments WHERE published ORDER BY display_order,slug');
   const byCategory=guide==='categories';
   const groups=await query('SELECT * FROM '+(byCategory?'categories WHERE enabled':'collections')+' ORDER BY display_order,name');
   return <section className="section"><p className="crumb"><a href="/">Home</a> / Browse</p><h1>{titles[guide]}</h1><div className="directory">{groups.map(entry=>{const group=entry.name;const items=rows.filter(g=>byCategory?g.category===group:g.collections.includes(group));return <a className="directory-row" href={byCategory?categoryUrl(group):collectionUrl(group)} key={group}>{(entry.image||items[0])&&<img src={entry.image||items[0].image} alt=""/>}<div><h2>{group}</h2>{entry.description&&<p>{entry.description}</p>}</div><small>{items.length} {items.length===1?'garment':'garments'}</small><span aria-hidden="true">↗</span></a>})}</div></section>;
 }
 const config=await settings();
 const [copy]=await query('SELECT body FROM site_copy WHERE page=$1',[guide]);
 const offer=guide==='custom'?await activeOffer():null;
 return <section className="section guide"><p className="crumb"><a href="/">Home</a> / {titles[guide]}</p><h1>{titles[guide]}</h1>
 {copy?.body&&guide!=='custom'&&<div className="reading"><p style={{whiteSpace:'pre-line'}}>{copy.body}</p>{guide==='about'&&config.instagram_handle&&<a href={'https://www.instagram.com/'+config.instagram_handle+'/'}>Instagram ↗</a>}{guide==='contact'&&<WhatsApp number={config.whatsapp_number}/>}{guide==='policies'&&<Delivery config={config}/>}</div>}
 {guide==='custom'&&offer?.scope!=='regular'&&<Offer offer={offer}/>}
 {guide==='custom'&&<div className="story"><img src="/atelier.jpg" alt="Gold embroidery on maroon fabric"/><div>{copy?.body?<p style={{whiteSpace:'pre-line'}}>{copy.body}</p>:<><h2>Plan your outfit</h2><p>Start with a sketch or reference image. Gather your measurements and describe the silhouette, fabric, colours and details you have in mind.</p><h3>Discuss your design</h3><p>Bhavna’z reviews feasibility and agrees the quotation with you on WhatsApp. Production requires an advance. You can add references until the design is finalised.</p></>}<p className="notice">Sign-in is required to submit a request. The custom request form will open in a later milestone.</p><WhatsApp number={config.whatsapp_number} floating/></div></div>}
 {!copy?.body&&guide==='about'&&<div className="story"><img src="/atelier.jpg" alt="An embroidered flower taking shape on an artisan’s hoop"/><div><h2>Handmade womenswear</h2><p>Bhavna’z brings ready-made designs and custom clothing together in one boutique. Explore pieces by silhouette, or bring your own references for an outfit made to your measurements.</p><a className="text-link" href="/custom">Explore custom outfits ↗</a>{config.instagram_handle&&<p><a href={'https://www.instagram.com/'+config.instagram_handle+'/'}>Bhavna’z on Instagram ↗</a></p>}</div></div>}
 {!copy?.body&&guide==='contact'&&<div className="reading"><h2>Speak with Bhavna’z</h2><p>For garment enquiries, custom designs, COD confirmation or help with an order, contact the boutique through WhatsApp.</p>{config.whatsapp_number?<WhatsApp number={config.whatsapp_number}/>:<p className="notice">The boutique’s WhatsApp contact will appear here once it is available.</p>}<a className="text-link" href="/faqs">Read the FAQs ↗</a></div>}
 {!copy?.body&&guide==='faqs'&&<div className="reading">{questions.map(([q,a])=><details key={q}><summary>{q}</summary><p>{a}</p></details>)}<a className="text-link" href="/policies">Shipping and returns ↗</a></div>}
 {!copy?.body&&guide==='policies'&&<div className="reading"><small>Local preview · Draft policy</small><h2>Shipping</h2><Delivery config={config}/><h2>Regular garments</h2><p>Contact Bhavna’z through WhatsApp for fitting problems, damage or another genuine product issue. Change-of-mind returns are excluded.</p><h2>Custom outfits</h2><p>Once production starts, returns and cancellations are considered only for genuine issues such as incorrect measurements caused by the boutique, defective stitching or damage.</p><h2>Reporting an issue</h2><p>Report damaged, defective or incorrect items within three days of delivery. Photos and videos are optional. Refund and cancellation discussions take place through WhatsApp.</p></div>}</section>;
}



