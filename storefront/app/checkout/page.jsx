import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { query } from '../../lib/database.mjs';
import { session, sessionKey } from '../../lib/auth/core.mjs';
import { settings, activeOffer } from '../../lib/store.jsx';
import { cartKey, getCartItems, computeSummary } from '../../lib/ordering.mjs';
import { CheckoutClient } from './checkout-client';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Checkout' };

export default async function CheckoutPage({ searchParams }) {
  const sp = await searchParams;
  const buyNowRaw = typeof sp?.buyNow === 'string' ? sp.buyNow : '';
  const nextUrl = buyNowRaw ? `/checkout?buyNow=${encodeURIComponent(buyNowRaw)}` : '/checkout';

  const cookieStore = await cookies();
  const customer = await session(cookieStore.get(sessionKey)?.value);
  if (!customer) {
    redirect(`/login?next=${encodeURIComponent(nextUrl)}`);
  }

  let items = [];
  let buyNow = null;
  if (buyNowRaw) {
    const [product, size, colour, qtyStr] = buyNowRaw.split(':');
    const quantity = Math.max(1, Math.floor(Number(qtyStr) || 1));
    const [g] = await query(
      `SELECT g.slug AS product, g.name, g.price_rupees, g.image, g.published, v.size, v.colour, v.stock
       FROM garments g JOIN variants v ON v.product=g.slug
       WHERE g.slug=$1 AND v.size=$2 AND v.colour=$3`,
      [product || '', size || '', colour || '']
    );
    if (g && g.published && g.stock >= quantity) {
      items = [{ ...g, quantity }];
      buyNow = { product: g.product, size: g.size, colour: g.colour, quantity };
    }
  } else {
    const cartToken = cookieStore.get(cartKey)?.value || null;
    items = await getCartItems({ customerId: customer.id, cartToken });
  }

  if (items.length === 0) {
    redirect('/cart');
  }

  const [[savedAddress], config, offer] = await Promise.all([
    query('SELECT street, locality, region, postal_code FROM customer_addresses WHERE customer_id=$1', [customer.id]),
    settings(),
    activeOffer(),
  ]);

  const summary = await computeSummary({ items, customerId: customer.id, config, offer });

  return (
    <section className="section">
      <h1>Checkout</h1>
      <CheckoutClient
        items={items}
        summary={summary}
        buyNow={buyNow}
        initial={{
          name: customer.name || '',
          phone: (customer.phone || '').replace(/^\+91/, ''),
          email: customer.email || '',
          address: savedAddress?.street || '',
          city: savedAddress?.locality || '',
          state: savedAddress?.region || '',
          pinCode: savedAddress?.postal_code || '',
        }}
      />
    </section>
  );
}
