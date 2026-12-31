import './theme.css';
import { connection } from 'next/server';
import { cookies } from 'next/headers';
import { query } from '../lib/database.mjs';
import { session, sessionKey } from '../lib/auth/core.mjs';
import { cartKey, getCartCount } from '../lib/ordering.mjs';
import { HeaderNav } from '../lib/header-nav';
import { Flower } from '../lib/store';
export const metadata = { title: {default:"Bhavna'z | Handmade Indian womenswear",template:"%s | Bhavna'z"}, description:"Discover handmade Indian womenswear and made-to-measure outfits by Bhavna’z." };
function Brand(){return <a className="brand" href="/" aria-label="Bhavna’z home"><Flower/>Bhavna’z</a>}
export default async function Layout({children}) {
  await connection();
  let categories = [];
  let cartCount = 0;
  try {
    categories = await query('SELECT name AS category FROM categories WHERE enabled ORDER BY display_order,name');
    const cookieStore = await cookies();
    const customer = await session(cookieStore.get(sessionKey)?.value);
    cartCount = await getCartCount({ customerId: customer?.id, cartToken: cookieStore.get(cartKey)?.value });
  } catch (error) {
    console.error('Failed to load navigation data:', error);
  }
  return <html lang="en"><body><a className="skip" href="#main">Skip to content</a><header className="mast"><a className="brand" href="/" aria-label="Bhavna’z home"><img className="brand-logo" src="/brand-logo.jpg" alt=""/>Bhavna’z</a><HeaderNav categories={categories.map(row => row.category)}/><div className="mast-tools"><a className="account-nav" href="/account">My Account</a><a className="search-icon" href="/cart" aria-label={`Cart (${cartCount} items)`} style={{position:'relative'}}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M6 7h12l-1 13H7L6 7Z"/><path d="M9 7V5a3 3 0 0 1 6 0v2"/></svg>{cartCount>0&&<span style={{position:'absolute',top:'2px',right:'2px',background:'var(--maroon)',color:'var(--ivory)',borderRadius:'999px',fontSize:'11px',lineHeight:'16px',minWidth:'16px',padding:'0 4px',textAlign:'center'}}>{cartCount}</span>}</a><a className="search-icon" href="/shop#search" aria-label="Search garments"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="10" cy="10" r="6.5"/><path d="m15 15 5 5"/></svg></a></div></header><main id="main">{children}</main><footer><div><Brand/><p>Handmade Indian womenswear</p></div><nav aria-label="Customer care"><a href="/about">About us</a><a href="/contact">Contact us</a><a href="/faqs">FAQs</a><a href="/policies">Shipping & returns</a></nav><small>Local preview · Sample garments and imagery</small></footer></body></html>;
}



