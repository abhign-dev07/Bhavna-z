import { NextResponse } from 'next/server';
import { randomBytes } from 'node:crypto';
import { query, transaction } from '../../../lib/database.mjs';
import { session, sessionKey } from '../../../lib/auth/core.mjs';
import { settings, activeOffer } from '../../../lib/store.jsx';
import {
  cartKey,
  getCartItems,
  computeSummary,
  validateCheckoutForm,
  createRazorpayOrder,
} from '../../../lib/ordering.mjs';

function makeOrderNumber() {
  const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const rand = randomBytes(3).toString('hex').toUpperCase();
  return `BHZ-${date}-${rand}`;
}

export async function POST(req) {
  const customer = await session(req.cookies.get(sessionKey)?.value);
  if (!customer) {
    return NextResponse.json({ error: 'Please sign in to place an order.' }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const parsed = validateCheckoutForm(body);
  if (parsed.error) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  const paymentMethod = body.paymentMethod === 'cod' ? 'cod' : body.paymentMethod === 'razorpay' ? 'razorpay' : null;
  if (!paymentMethod) {
    return NextResponse.json({ error: 'Select a valid payment method.' }, { status: 400 });
  }

  const idempotencyKey = String(body.idempotencyKey || '').trim() || null;
  if (idempotencyKey) {
    const [existing] = await query(
      'SELECT order_number, payment_method, payment_status, total_rupees, razorpay_order_id FROM orders WHERE idempotency_key=$1 AND customer_id=$2',
      [idempotencyKey, customer.id]
    );
    if (existing) {
      return NextResponse.json({
        orderNumber: existing.order_number,
        paymentMethod: existing.payment_method,
        paymentStatus: existing.payment_status,
        totalRupees: existing.total_rupees,
        razorpayOrderId: existing.razorpay_order_id,
        razorpayKeyId: process.env.RAZORPAY_KEY_ID || null,
      });
    }
  }

  let items = [];
  let source = 'cart';
  if (body.buyNow && body.buyNow.product) {
    source = 'buy_now';
    const qty = Math.max(1, Math.floor(Number(body.buyNow.quantity) || 1));
    const [g] = await query(
      `SELECT g.slug AS product, g.name, g.price_rupees, g.published, v.size, v.colour, v.stock
       FROM garments g
       JOIN variants v ON v.product=g.slug
       WHERE g.slug=$1 AND v.size=$2 AND v.colour=$3`,
      [String(body.buyNow.product), String(body.buyNow.size || ''), String(body.buyNow.colour || '')]
    );
    if (!g || !g.published || g.stock < qty) {
      return NextResponse.json({ error: 'Selected item is out of stock.' }, { status: 400 });
    }
    items = [{ ...g, quantity: qty }];
  } else {
    const cartToken = req.cookies.get(cartKey)?.value || null;
    items = await getCartItems({ customerId: customer.id, cartToken });
    if (items.length === 0) {
      return NextResponse.json({ error: 'Your cart is empty.' }, { status: 400 });
    }
    for (const item of items) {
      if (!item.published || item.stock == null || item.stock < item.quantity) {
        return NextResponse.json({ error: `${item.name} (${item.size}, ${item.colour}) is out of stock.` }, { status: 400 });
      }
    }
  }

  const [config, offer] = await Promise.all([settings(), activeOffer()]);
  const summary = await computeSummary({ items, customerId: customer.id, config, offer });

  if (paymentMethod === 'cod' && !summary.codAllowed) {
    return NextResponse.json(
      { error: `Cash on Delivery is available only for orders up to ₹${summary.codLimit}.` },
      { status: 400 }
    );
  }

  const orderNumber = makeOrderNumber();
  let razorpayOrder = null;
  if (paymentMethod === 'razorpay') {
    try {
      razorpayOrder = await createRazorpayOrder({
        amountPaise: summary.total * 100,
        receipt: orderNumber,
      });
    } catch (e) {
      return NextResponse.json({ error: e.message || 'Unable to initiate Razorpay payment.' }, { status: 500 });
    }
  }

  const v = parsed.values;
  await transaction(async (db) => {
    const [created] = (
      await db.query(
        `INSERT INTO orders(
          order_number, customer_id, status, payment_method, payment_status,
          subtotal_rupees, discount_rupees, delivery_rupees, total_rupees,
          customer_name, customer_phone, customer_email, address_line, city, state, pin_code,
          razorpay_order_id, idempotency_key, stock_deducted, source
        ) VALUES($1,$2,'Placed',$3,'pending',$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18)
        RETURNING id`,
        [
          orderNumber,
          customer.id,
          paymentMethod,
          summary.subtotal,
          summary.discount,
          summary.delivery,
          summary.total,
          v.name,
          v.phone,
          v.email,
          v.address,
          v.city,
          v.state,
          v.pinCode,
          razorpayOrder?.id || null,
          idempotencyKey,
          paymentMethod === 'cod',
          source,
        ]
      )
    ).rows;

    for (const item of items) {
      const lineTotal = Number(item.price_rupees) * Number(item.quantity);
      await db.query(
        `INSERT INTO order_items(order_id, product, product_name, size, colour, quantity, unit_price_rupees, line_total_rupees)
         VALUES($1,$2,$3,$4,$5,$6,$7,$8)`,
        [created.id, item.product, item.name, item.size, item.colour, item.quantity, item.price_rupees, lineTotal]
      );
      if (paymentMethod === 'cod') {
        await db.query(
          'UPDATE variants SET stock=GREATEST(0, stock-$1) WHERE product=$2 AND size=$3 AND colour=$4',
          [item.quantity, item.product, item.size, item.colour]
        );
      }
    }

    if (paymentMethod === 'cod' && source === 'cart') {
      await db.query('DELETE FROM cart_items WHERE customer_id=$1', [customer.id]);
    }
  });

  return NextResponse.json({
    orderNumber,
    paymentMethod,
    paymentStatus: 'pending',
    totalRupees: summary.total,
    razorpayOrderId: razorpayOrder?.id || null,
    razorpayKeyId: process.env.RAZORPAY_KEY_ID || null,
  });
}
