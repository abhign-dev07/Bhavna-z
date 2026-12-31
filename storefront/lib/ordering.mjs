import { createHmac, timingSafeEqual } from 'node:crypto';
import { query } from './database.mjs';

export const cartKey = 'bhz_cart';

export async function mergeGuestCart(customerId, cartToken) {
  if (!customerId || !cartToken) return;
  const guestRows = await query('SELECT id, product, size, colour, quantity FROM cart_items WHERE cart_token=$1 AND customer_id IS NULL', [cartToken]);
  for (const row of guestRows) {
    const [existing] = await query(
      'SELECT id, quantity FROM cart_items WHERE customer_id=$1 AND product=$2 AND size=$3 AND colour=$4',
      [customerId, row.product, row.size, row.colour]
    );
    if (existing) {
      await query('UPDATE cart_items SET quantity=quantity+$1, updated_at=now() WHERE id=$2', [row.quantity, existing.id]);
      await query('DELETE FROM cart_items WHERE id=$1', [row.id]);
    } else {
      await query('UPDATE cart_items SET customer_id=$1, cart_token=NULL, updated_at=now() WHERE id=$2', [customerId, row.id]);
    }
  }
}

export async function getCartItems({ customerId, cartToken }) {
  if (!customerId && !cartToken) return [];
  if (customerId && cartToken) await mergeGuestCart(customerId, cartToken);
  const where = customerId ? 'ci.customer_id=$1' : 'ci.cart_token=$1 AND ci.customer_id IS NULL';
  const param = customerId || cartToken;
  return query(
    `SELECT ci.id, ci.product, ci.size, ci.colour, ci.quantity,
            g.name, g.price_rupees, g.image, g.published, v.stock
     FROM cart_items ci
     JOIN garments g ON g.slug=ci.product
     LEFT JOIN variants v ON v.product=ci.product AND v.size=ci.size AND v.colour=ci.colour
     WHERE ${where}
     ORDER BY ci.created_at, ci.id`,
    [param]
  );
}

export async function getCartCount({ customerId, cartToken }) {
  if (!customerId && !cartToken) return 0;
  const where = customerId ? 'customer_id=$1' : 'cart_token=$1 AND customer_id IS NULL';
  const param = customerId || cartToken;
  const [row] = await query(`SELECT COALESCE(SUM(quantity),0)::int AS total FROM cart_items WHERE ${where}`, [param]);
  return row?.total || 0;
}

export async function isFirstOrderCustomer(customerId) {
  if (!customerId) return false;
  const [row] = await query(
    "SELECT count(*)::int AS c FROM orders WHERE customer_id=$1 AND status<>'Cancelled' AND payment_status<>'failed'",
    [customerId]
  );
  return (row?.c || 0) === 0;
}

export async function computeSummary({ items, customerId, config, offer }) {
  const subtotal = items.reduce((sum, item) => sum + Number(item.price_rupees) * Number(item.quantity), 0);
  const firstOrder = await isFirstOrderCustomer(customerId);
  const offerEligible = Boolean(offer && offer.scope !== 'custom' && (offer.eligible !== 'first' || firstOrder));
  const discount = offerEligible ? Math.round((subtotal * Number(offer.percent || 0)) / 100) : 0;
  const afterDiscount = Math.max(0, subtotal - discount);
  const freeAbove = config.free_threshold != null ? Number(config.free_threshold) : null;
  const baseDelivery = config.delivery_charge != null ? Number(config.delivery_charge) : 0;
  const delivery = freeAbove != null && afterDiscount >= freeAbove ? 0 : baseDelivery;
  const total = afterDiscount + delivery;
  const codLimit = config.cod_limit_rupees != null ? Number(config.cod_limit_rupees) : null;
  const codAllowed = codLimit == null || total <= codLimit;
  return { subtotal, discount, delivery, total, firstOrder, offerEligible, codAllowed, codLimit, freeAbove, baseDelivery };
}

export function validateCheckoutForm(data) {
  const name = String(data.name || '').trim();
  const phone = String(data.phone || '').replace(/\s+/g, '').replace(/^\+91/, '');
  const email = String(data.email || '').trim().toLowerCase();
  const address = String(data.address || '').trim();
  const city = String(data.city || '').trim();
  const state = String(data.state || '').trim();
  const pinCode = String(data.pinCode || '').trim();

  if (name.length < 2) return { error: 'Enter your full name.' };
  if (!/^[6-9]\d{9}$/.test(phone)) return { error: 'Enter a valid 10-digit Indian mobile number.' };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: 'Enter a valid email address.' };
  if (address.length < 5) return { error: 'Enter your full street address.' };
  if (city.length < 2) return { error: 'Enter your city.' };
  if (state.length < 2) return { error: 'Enter your state.' };
  if (!/^\d{6}$/.test(pinCode)) return { error: 'Enter a valid 6-digit PIN code.' };

  return { values: { name, phone, email, address, city, state, pinCode } };
}

export async function createRazorpayOrder({ amountPaise, receipt }) {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) {
    throw new Error('Razorpay keys are not configured.');
  }
  const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
  const res = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${auth}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      amount: amountPaise,
      currency: 'INR',
      receipt,
    }),
  });
  const body = await res.json();
  if (!res.ok) {
    throw new Error(body?.error?.description || 'Unable to create Razorpay order.');
  }
  return body;
}

export function verifyRazorpaySignature({ orderId, paymentId, signature }) {
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keySecret || !orderId || !paymentId || !signature) return false;
  const expected = createHmac('sha256', keySecret).update(`${orderId}|${paymentId}`).digest('hex');
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(String(signature), 'utf8');
  return a.length === b.length && timingSafeEqual(a, b);
}

export function verifyWebhookSignature(rawBody, signature) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret || !signature) return false;
  const expected = createHmac('sha256', secret).update(rawBody).digest('hex');
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(String(signature), 'utf8');
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function markOrderPaid(db, { razorpayOrderId, razorpayPaymentId }) {
  const [order] = (
    await db.query(
      'SELECT id, order_number, customer_id, payment_status, stock_deducted, source FROM orders WHERE razorpay_order_id=$1 FOR UPDATE',
      [razorpayOrderId]
    )
  ).rows;
  if (!order) return null;

  if (order.payment_status !== 'paid') {
    await db.query(
      "UPDATE orders SET payment_status='paid', status='Placed', razorpay_payment_id=$2, updated_at=now() WHERE id=$1",
      [order.id, razorpayPaymentId]
    );
  }

  if (!order.stock_deducted) {
    const items = (await db.query('SELECT product, size, colour, quantity FROM order_items WHERE order_id=$1', [order.id])).rows;
    for (const item of items) {
      await db.query(
        'UPDATE variants SET stock=GREATEST(0, stock-$1) WHERE product=$2 AND size=$3 AND colour=$4',
        [item.quantity, item.product, item.size, item.colour]
      );
    }
    await db.query('UPDATE orders SET stock_deducted=true WHERE id=$1', [order.id]);
    if (order.source === 'cart') {
      await db.query('DELETE FROM cart_items WHERE customer_id=$1', [order.customer_id]);
    }
  }
  return order;
}
