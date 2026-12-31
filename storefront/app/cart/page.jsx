import { cookies } from 'next/headers';
import { session, sessionKey } from '../../lib/auth/core.mjs';
import { settings, activeOffer } from '../../lib/store.jsx';
import { cartKey, getCartItems, computeSummary } from '../../lib/ordering.mjs';
import { CartClient } from './cart-client';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Shopping cart' };

export default async function CartPage() {
  const cookieStore = await cookies();
  const customer = await session(cookieStore.get(sessionKey)?.value);
  const cartToken = cookieStore.get(cartKey)?.value || null;
  const [items, config, offer] = await Promise.all([
    getCartItems({ customerId: customer?.id, cartToken }),
    settings(),
    activeOffer(),
  ]);
  const summary = await computeSummary({ items, customerId: customer?.id, config, offer });

  return (
    <section className="section">
      <h1>Your cart</h1>
      <CartClient initialItems={items} summary={summary} signedIn={Boolean(customer)} />
    </section>
  );
}
