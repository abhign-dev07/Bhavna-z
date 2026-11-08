export const price=value=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0}).format(value);
export const collectionUrl=name=>'/shop?collection='+encodeURIComponent(name);
export const categoryUrl=name=>'/shop?category='+encodeURIComponent(name);
export function Cards({rows}){
  return <div className="grid">{rows.map(g=><a className="card" key={g.slug} href={'/garments/'+encodeURIComponent(g.slug)}><img src={g.image} alt={g.name} loading="lazy"/><div className="card-body"><small>{g.category}{g.is_sample?' · Sample':''}</small><h3>{g.name}</h3><span>{price(g.price_rupees)}</span>{g.in_stock===false&&<small className="stock-label">Out of stock</small>}</div></a>)}</div>;
}

