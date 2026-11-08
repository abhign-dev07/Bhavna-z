import {query} from '../lib/database.mjs';
import {Cards} from '../lib/ui';
import {settings,activeOffer,Offer,WhatsApp} from '../lib/store';
export const dynamic='force-dynamic';
export default async function Home(){
 const [[banner],sections,items,offer,config]=await Promise.all([
 query('SELECT * FROM banners WHERE enabled'),
 query('SELECT * FROM home_sections WHERE enabled ORDER BY display_order,heading'),
 query('SELECT sp.section_id,g.* FROM section_products sp JOIN public_catalogue g ON g.slug=sp.product JOIN home_sections h ON h.id=sp.section_id WHERE g.published AND h.enabled ORDER BY g.display_order,g.slug'),
 activeOffer(),settings()]);
 return <>{banner?<section className="hero"><div className="copy"><h1>{banner.heading}</h1><p className="intro">{banner.description}</p><a className="button" href={banner.destination}>{banner.button} ↗</a></div><div className="hero-art"><img src={banner.image} alt="" fetchPriority="high"/></div></section>:<h1 className="section">Bhavna’z</h1>}<Offer offer={offer}/>
 {sections.map(s=>s.kind==='custom'?<section className="custom" key={s.id}><img src="/atelier.jpg" alt="Gold embroidery in progress"/><div><h2>{s.heading}</h2><p>{s.description}</p><a className="text-link" href="/custom">Create Your Custom Outfit ↗</a></div></section>:<section className="section" key={s.id}><h2>{s.heading}</h2>{s.description&&<p>{s.description}</p>}<Cards rows={items.filter(g=>g.section_id===s.id)}/></section>)}
 <WhatsApp number={config.whatsapp_number} floating/></>;
}