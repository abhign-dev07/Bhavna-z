import { NextResponse } from 'next/server';
import { query } from '../../../lib/database.mjs';
import { session, sessionKey, randomToken, cookieOptions, originFor } from '../../../lib/auth/core.mjs';
import { cartKey, getCartItems, getCartCount } from '../../../lib/ordering.mjs';

function getCartCookie(req) {
  return req.cookies.get(cartKey)?.value || null;
}

export async function GET(req) {
  const customer = await session(req.cookies.get(sessionKey)?.value);
  const cartToken = getCartCookie(req);
  const items = await getCartItems({ customerId: customer?.id, cartToken });
  const count = items.reduce((s, i) => s + Number(i.quantity), 0);
  return NextResponse.json({ items, count });
}

export async function POST(req) {
  const customer = await session(req.cookies.get(sessionKey)?.value);
  let cartToken = getCartCookie(req);
  let setNewCookie = false;
  if (!customer && !cartToken) {
    cartToken = randomToken();
    setNewCookie = true;
  }

  const body = await req.json().catch(() => ({}));
  const product = String(body.product || '').trim();
  const size = String(body.size || '').trim();
  const colour = String(body.colour || '').trim();
  const quantity = Math.max(1, Math.floor(Number(body.quantity) || 1));

  if (!product || !size || !colour) {
    return NextResponse.json({ error: 'Select size and colour.' }, { status: 400 });
  }

  const [variant] = await query(
    `SELECT v.stock, g.published FROM variants v JOIN garments g ON g.slug=v.product
     WHERE v.product=$1 AND v.size=$2 AND v.colour=$3`,
    [product, size, colour]
  );
  if (!variant || !variant.published || variant.stock <= 0) {
    return NextResponse.json({ error: 'This size and colour is out of stock.' }, { status: 400 });
  }

  const where = customer ? 'customer_id=$1' : 'cart_token=$1 AND customer_id IS NULL';
  const ownerParam = customer ? customer.id : cartToken;
  const [existing] = await query(
    `SELECT id, quantity FROM cart_items WHERE ${where} AND product=$2 AND size=$3 AND colour=$4`,
    [ownerParam, product, size, colour]
  );

  const nextQty = (existing?.quantity || 0) + quantity;
  if (nextQty > variant.stock) {
    return NextResponse.json({ error: `Only ${variant.stock} in stock.` }, { status: 400 });
  }

  if (existing) {
    await query('UPDATE cart_items SET quantity=$1, updated_at=now() WHERE id=$2', [nextQty, existing.id]);
  } else {
    await query(
      'INSERT INTO cart_items(customer_id, cart_token, product, size, colour, quantity) VALUES($1,$2,$3,$4,$5,$6)',
      [customer?.id || null, customer ? null : cartToken, product, size, colour, quantity]
    );
  }

  const count = await getCartCount({ customerId: customer?.id, cartToken: customer ? null : cartToken });
  const res = NextResponse.json({ ok: true, count });
  if (setNewCookie) {
    let origin = 'http://localhost:3000';
    try { origin = originFor(req); } catch {}
    res.cookies.set(cartKey, cartToken, cookieOptions(origin, 60 * 60 * 24 * 30));
  }
  return res;
}

export async function PATCH(req) {
  const customer = await session(req.cookies.get(sessionKey)?.value);
  const cartToken = getCartCookie(req);
  if (!customer && !cartToken) return NextResponse.json({ error: 'Cart is empty.' }, { status: 400 });

  const body = await req.json().catch(() => ({}));
  const id = String(body.id || '').trim();
  const quantity = Math.floor(Number(body.quantity) || 0);
  if (!id) return NextResponse.json({ error: 'Missing cart item.' }, { status: 400 });

  const where = customer ? 'customer_id=$2' : 'cart_token=$2 AND customer_id IS NULL';
  const ownerParam = customer ? customer.id : cartToken;

  if (quantity <= 0) {
    await query(`DELETE FROM cart_items WHERE id=$1 AND ${where}`, [id, ownerParam]);
  } else {
    const [item] = await query(
      `SELECT ci.id, v.stock FROM cart_items ci
       LEFT JOIN variants v ON v.product=ci.product AND v.size=ci.size AND v.colour=ci.colour
       WHERE ci.id=$1 AND ${where.replace('customer_id', 'ci.customer_id').replace('cart_token', 'ci.cart_token')}`,
      [id, ownerParam]
    );
    if (!item) return NextResponse.json({ error: 'Item not found.' }, { status: 404 });
    if (item.stock != null && quantity > item.stock) {
      return NextResponse.json({ error: `Only ${item.stock} in stock.` }, { status: 400 });
    }
    await query(`UPDATE cart_items SET quantity=$1, updated_at=now() WHERE id=$2 AND ${where}`, [quantity, id, ownerParam]);
  }

  const count = await getCartCount({ customerId: customer?.id, cartToken: customer ? null : cartToken });
  return NextResponse.json({ ok: true, count });
}

export async function DELETE(req) {
  const customer = await session(req.cookies.get(sessionKey)?.value);
  const cartToken = getCartCookie(req);
  if (!customer && !cartToken) return NextResponse.json({ ok: true, count: 0 });

  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  const where = customer ? 'customer_id=$1' : 'cart_token=$1 AND customer_id IS NULL';
  const ownerParam = customer ? customer.id : cartToken;

  if (id) {
    await query(`DELETE FROM cart_items WHERE id=$1 AND ${where}`, [id, ownerParam]);
  } else {
    await query(`DELETE FROM cart_items WHERE ${where}`, [ownerParam]);
  }
  const count = await getCartCount({ customerId: customer?.id, cartToken: customer ? null : cartToken });
  return NextResponse.json({ ok: true, count });
}
