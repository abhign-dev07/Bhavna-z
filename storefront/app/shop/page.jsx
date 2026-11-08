import {query} from '../../lib/database.mjs';
import {Cards} from '../../lib/ui';
export const metadata={title:'Shop the catalogue'};
export default async function Shop({searchParams}){
  const params=await searchParams;
  const q=typeof params.q==='string'?params.q.trim():'';
  const collection=typeof params.collection==='string'?params.collection:'';
  const category=typeof params.category==='string'?params.category:'';
  const rows=await query("SELECT * FROM public_catalogue WHERE published AND strpos(lower(name),lower($1))>0 AND ($2='' OR $2=ANY(collections)) AND ($3='' OR (category_enabled AND category=$3)) ORDER BY display_order,slug",[q,collection,category]);
  return <section className="section"><p className="crumb"><a href="/">Home</a> / <a href="/shop">Shop all</a></p><h1>{collection||category||'Shop all'}</h1><div className="shop-tools"><form action="/shop" role="search">{collection && <input type="hidden" name="collection" value={collection}/>}{category && <input type="hidden" name="category" value={category}/>}<input id="search" name="q" type="search" defaultValue={q} aria-label="Search garments by name" placeholder="Search garments by name"/><button>Search</button></form><small>{rows.length} {rows.length===1?'garment':'garments'}</small></div>{rows.length?<Cards rows={rows}/>:<div className="empty"><h2>No garments found</h2><p>Try another garment name or browse the full catalogue.</p><a className="button" href="/shop">View all garments</a></div>}</section>;
}

