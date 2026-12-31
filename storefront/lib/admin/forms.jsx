import {GalleryEditor} from './gallery.jsx';
import {query} from '../database.mjs';
function Field({name,label,value='',type='text',required=false,multiple=false,accept,list}){
 const id=undefined;
 return <label>{label}<input name={name} type={type} defaultValue={type==='file'?undefined:value??''} required={required} multiple={multiple} accept={accept} list={list} min={type==='number'?0:undefined}/></label>;
}
function Area({name,label,value,required=false}){return <label>{label}<textarea required={required} name={name} defaultValue={value||''} rows="3"/></label>}
function Flag({name,label,on}){return <label className="check"><input type="checkbox" name={name} defaultChecked={on}/>{label}</label>}
function Select({name,label,options,value}){return <label>{label}<select required name={name} defaultValue={value}>{options.map(([key,title])=><option key={key} value={key}>{title}</option>)}</select></label>}
function Checks({name,label,options,selected=[]}){return <fieldset><legend>{label}</legend>{options.map(([key,title])=><label className="check" key={key}><input type="checkbox" name={name} value={key} defaultChecked={selected.includes(key)}/>{title}</label>)}</fieldset>}
function ImageField({label='Image',name='image',multiple=false}){return <Field {...{label,name,multiple}} type="file" accept="image/jpeg,image/png,image/webp"/>}
function Position({row}){return <Field label="Display order (lowest first)" name="display_order" type="number" value={row.display_order??0} required/>}
function Hidden({values}){return Object.entries(values).map(([name,value])=><input type="hidden" key={name} name={name} value={value}/>)}
function Editor({type,title,identity={},children}){
 const action='/admin/actions/'+type;
 return <details className="editor"><summary>{title}</summary><form action={action} method="post" encType="multipart/form-data"><Hidden values={identity}/>{children}{type==='products'?<div className="gallery-tools"><button name="visibility" value="publish">Publish to shop</button><button name="visibility" value="draft">Save as draft</button></div>:<button>Save changes</button>}</form>{identity.id&&<form method="post" action={action} className="remove"><Hidden values={{...identity,operation:'delete'}}/><label className="check"><input required type="checkbox" name="confirm" value="yes"/>Confirm permanent deletion of {title}</label><button>Delete {type==='products'?'product':'entry'}</button></form>}</details>;
}
function Products({rows,categories,collections}){
 return [{},...rows].map(g=><Editor key={g.slug||'new'} type="products" title={g.slug?g.name+' · '+(g.published?'Published':'Draft'):'Add product'} identity={g.slug?{id:g.slug}:{}}>
   <Field label="Product name" name="name" value={g.name} required/><Area label="Description" name="description" value={g.description} required/>
   <Field label="Price (₹)" name="price" type="number" value={g.price_rupees} required/><Select label="Category" name="category" options={categories.filter(c=>c.enabled||c.name===g.category).map(c=>[c.name,c.name+(c.enabled?'':' (disabled)')])} value={g.category}/>
   <Checks name="collections" label="Collections" options={collections.map(c=>[c.name,c.name])} selected={g.collections}/>
   {g.image&&<img className="thumb" src={g.image} alt="Current primary"/>}<ImageField label="Primary image (required to publish)"/>
   <GalleryEditor images={g.gallery} captions={g.gallery_captions}/>
   <Field type="file" name="video" label="Optional MP4 video" accept="video/mp4"/>{g.video&&<Flag name="remove_video" label="Remove current video"/>}
   <Area label="Fabric / material" name="fabric" value={g.fabric}/><Area label="Care instructions" name="care" value={g.care}/><Area label="Other details" name="other_info" value={g.other_info}/>
   <Position row={g}/>{g.published&&<a href={'/garments/'+g.slug}>View on storefront ↗</a>}
 </Editor>);
}
function Inventory({rows,variants}){
 const options=rows.map(g=>[g.slug,g.name]);
 return <><datalist id="standard-sizes">{['XS','S','M','L','XL','XXL','One size'].map(s=><option key={s}>{s}</option>)}</datalist>{[{},...variants].map(v=><Editor key={JSON.stringify([v.product,v.size,v.colour])} type="inventory" title={v.product?v.name+' · '+v.size+' / '+v.colour+' · '+(v.stock?v.stock+' in stock':'Out of stock'):'Add size and colour'} identity={v.product?{id:v.product,old_size:v.size,old_colour:v.colour}:{}}>
 {v.product?<input type="hidden" name="product" value={v.product}/>:<Select name="product" label="Product" options={options}/>}
 <Field label="Size" list="standard-sizes" name="size" value={v.size} required/><Field label="Colour" name="colour" value={v.colour} required/><Field label="Stock quantity" name="stock" type="number" value={v.stock??0} required/>
 </Editor>)}</>;
}
function Groups({rows,type}){
 const label=type==='categories'?'category':'collection';
 return [{},...rows].map(r=><Editor key={r.id||'new'} type={type} title={r.name?r.name+(r.enabled===false?' · Disabled':''):'Add '+label} identity={r.id?{id:r.id}:{}}><Field name="name" label="Name" value={r.name} required/><Area name="description" label="Description" value={r.description}/>{type==='categories'&&<Select name="category_status" label="Category visibility" value={r.enabled===false?'disabled':'enabled'} options={[['enabled','Enabled'],['disabled','Disabled']]}/>}<ImageField/>{r.image&&<Flag name="remove_image" label="Remove current image"/>}<Position row={r}/></Editor>);
}
function Banners({rows}){return <><h2>Banners</h2>{[{},...rows].map(b=><Editor key={b.id||'new'} type="banners" title={b.id?b.heading+(b.enabled?' · Active':' · Hidden'):'Add banner'} identity={b.id?{id:b.id}:{}}><Field name="heading" label="Heading" value={b.heading} required/><Area name="description" label="Description" value={b.description}/><ImageField label="Banner image"/><Field name="button" label="Button text" value={b.button} required/><Field name="destination" label="Button destination (e.g. /shop)" value={b.destination||'/shop'} required/><Flag name="enabled" label="Show this banner in place of the current banner" on={b.enabled}/></Editor>)}</>}
function Sections({rows,products}){return <><h2>Homepage sections</h2>{[{},...rows].map(r=><Editor key={r.id||'new'} type="sections" title={r.id?r.heading+(r.enabled?'':' · Hidden'):'Add section'} identity={r.id?{id:r.id}:{}}><Field name="heading" label="Heading" value={r.heading} required/><Area name="description" label="Description" value={r.description}/><Select name="kind" label="Section layout" options={[[ 'products','Product selection'],['custom','Custom outfit feature']]} value={r.kind}/><Checks name="products" label="Garments for product selection" options={products.map(g=>[g.slug,g.name])} selected={r.products}/><Position row={r}/><Flag name="enabled" label="Visible on homepage" on={r.enabled??true}/></Editor>)}</>}
function Promotions({rows}){return [{},...rows].map(r=><Editor key={r.id||'new'} type="promotions" title={r.id?r.heading+' · '+r.percent+'%'+(r.enabled?' · Enabled':' · Disabled'):'Add promotional offer'} identity={r.id?{id:r.id}:{}}><Field name="heading" label="Heading" value={r.heading} required/><Area name="description" label="Description" value={r.description}/><Field name="percent" label="Discount percentage (1–100)" type="number" value={r.percent} required/><Select name="eligible" label="Eligible customers" value={r.eligible} options={[[ 'first','First order only'],['everyone','All customers']]}/><Select name="scope" label="Applies to" value={r.scope} options={[[ 'both','Regular and customised outfits'],['regular','Regular products'],['custom','Customised outfits']]}/><Field name="starts" label="Start date (optional)" type="date" value={r.starts}/><Field name="ends" label="End date (optional)" type="date" value={r.ends}/><Flag name="enabled" label="Enable this offer in place of the current offer" on={r.enabled}/></Editor>)}
async function Settings(){
 const [[s],copy]=await Promise.all([query('SELECT * FROM storefront_settings'),query('SELECT * FROM site_copy')]);
 return <form className="settings-form" action="/admin/actions/settings" method="post"><Field name="whatsapp_number" label="WhatsApp Business number (international)" value={s.whatsapp_number}/><Field name="instagram_handle" label="Instagram handle" value={s.instagram_handle}/><Field name="delivery_charge" type="number" label="Delivery charge (₹)" value={s.delivery_charge}/><Field name="free_threshold" type="number" label="Free delivery above (₹)" value={s.free_threshold}/><h2>Website copy</h2><p>Leave a page blank to use the original boutique text.</p>{[['about','About us'],['custom','Custom outfit guide'],['contact','Contact us'],['faqs','Frequently asked questions'],['policies','Shipping and return policy']].map(([page,label])=><Area key={page} name={page} label={label} value={copy.find(x=>x.page===page)?.body}/>)}<button>Save settings</button></form>;
}
export async function AdminSection({tab}){
 switch(tab){
 case 'products':return <Products rows={await query('SELECT * FROM garments ORDER BY display_order,name')} categories={await query('SELECT name,enabled FROM categories ORDER BY display_order,name')} collections={await query('SELECT name FROM collections ORDER BY display_order,name')}/>;
 case 'inventory':return <Inventory rows={await query('SELECT slug,name FROM garments ORDER BY name')} variants={await query('SELECT v.*,g.name FROM variants v JOIN garments g ON g.slug=v.product ORDER BY g.name,v.colour,v.size')}/>;
 case 'categories':case 'collections':return <Groups type={tab} rows={await query('SELECT * FROM '+tab+' ORDER BY display_order,name')}/>;
 case 'homepage':return <><Banners rows={await query('SELECT * FROM banners ORDER BY enabled DESC,heading')}/><Sections products={await query('SELECT slug,name FROM garments ORDER BY display_order,name')} rows={await query('SELECT h.*,ARRAY(SELECT product FROM section_products WHERE section_id=h.id) AS products FROM home_sections h ORDER BY display_order,heading')}/></>;
 case 'promotions':return <Promotions rows={await query('SELECT p.*,starts::text AS starts,ends::text AS ends FROM promotions p ORDER BY enabled DESC,heading')}/>;
 case 'settings':return <Settings/>;
 case 'orders':{
  const orders=await query('SELECT id,order_number,customer_name,customer_phone,status,payment_method,payment_status,total_rupees,created_at FROM orders ORDER BY created_at DESC');
  return orders.length===0?<p>No orders yet.</p>:<div className="owner-list">{orders.map(o=><form key={o.id} method="post" action="/admin/actions/orders" className="owner-form" style={{borderBottom:'1px solid var(--gold)',paddingBottom:'16px'}}><input type="hidden" name="id" value={o.id}/><p><strong><a className="text-link" href={'/orders/'+o.order_number}>{o.order_number}</a></strong> · {o.customer_name} ({o.customer_phone}) · ₹{Number(o.total_rupees).toLocaleString('en-IN')} · {o.payment_method==='cod'?'COD':`Razorpay (${o.payment_status})`}</p><label>Status <select name="status" defaultValue={o.status}>{['Placed','Confirmed','Shipped','Delivered','Cancelled'].map(s=><option key={s} value={s}>{s}</option>)}</select></label><button>Update status</button></form>)}</div>;
 }
 default:{
  const [counts]=await query('SELECT (SELECT count(*) FROM garments WHERE published) AS published,(SELECT count(*) FROM garments WHERE NOT published) AS drafts,(SELECT count(*) FROM variants WHERE stock=0) AS unavailable');
  return <div className="owner-stats">{[['Published products',counts.published,'products'],['Draft products',counts.drafts,'products'],['Out-of-stock variants',counts.unavailable,'inventory']].map(([name,count,path])=><a key={name} href={'/admin/'+path}><strong>{count}</strong>{name}</a>)}</div>;
 }
 }
}
