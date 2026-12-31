import { notFound, redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { query } from '../../../lib/database.mjs';
import { session, sessionKey } from '../../../lib/auth/core.mjs';
import { isOwner, ownerKey } from '../../../lib/admin/security.mjs';
import { price } from '../../../lib/ui';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Order confirmation', robots: { index: false } };

export default async function OrderConfirmation({ params }) {
  const { orderNumber } = await params;
  const cookieStore = await cookies();
  const [customer, owner] = await Promise.all([
    session(cookieStore.get(sessionKey)?.value),
    isOwner(cookieStore.get(ownerKey)?.value),
  ]);

  if (!customer && !owner) {
    redirect(`/login?next=${encodeURIComponent('/orders/' + orderNumber)}`);
  }

  const [order] = await query('SELECT * FROM orders WHERE order_number=$1', [orderNumber]);
  if (!order || (!owner && order.customer_id !== customer?.id)) {
    notFound();
  }

  const items = await query('SELECT * FROM order_items WHERE order_id=$1 ORDER BY id', [order.id]);

  return (
    <section className="section">
      <p className="label">Order confirmation</p>
      <h1>Order {order.order_number}</h1>
      <p>
        Status: <strong>{order.status}</strong> · Payment:{' '}
        <strong>{order.payment_method === 'cod' ? 'Cash on Delivery' : `Razorpay (${order.payment_status})`}</strong>
      </p>

      <div className="story" style={{ marginTop: '24px' }}>
        <div>
          <h2>Items</h2>
          {items.map((item) => (
            <p key={item.id}>
              {item.product_name} ({item.size}, {item.colour}) × {item.quantity} — <strong>{price(item.line_total_rupees)}</strong>
            </p>
          ))}
          <p>Subtotal: {price(order.subtotal_rupees)}</p>
          {order.discount_rupees > 0 && <p>First-order discount: −{price(order.discount_rupees)}</p>}
          <p>Delivery: {order.delivery_rupees === 0 ? 'Free' : price(order.delivery_rupees)}</p>
          <p style={{ fontSize: '20px' }}>Total: <strong>{price(order.total_rupees)}</strong></p>
        </div>

        <div style={{ background: 'var(--cream)', padding: '24px', border: '1px solid var(--gold)' }}>
          <h2>Delivery address</h2>
          <p>{order.customer_name}</p>
          <p>{order.address_line}</p>
          <p>{order.city}, {order.state} – {order.pin_code}</p>
          <p>Phone: {order.customer_phone}</p>
          <p>Email: {order.customer_email}</p>
        </div>
      </div>

      <p style={{ marginTop: '24px' }}>
        <a className="button" href="/account">View in My Account</a>
      </p>
    </section>
  );
}
