import { NextResponse } from 'next/server';
import { query, transaction } from '../../../../lib/database.mjs';
import { session, sessionKey } from '../../../../lib/auth/core.mjs';
import { verifyRazorpaySignature, markOrderPaid } from '../../../../lib/ordering.mjs';

export async function POST(req) {
  const customer = await session(req.cookies.get(sessionKey)?.value);
  if (!customer) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const razorpayOrderId = String(body.razorpay_order_id || '').trim();
  const razorpayPaymentId = String(body.razorpay_payment_id || '').trim();
  const razorpaySignature = String(body.razorpay_signature || '').trim();
  const failed = Boolean(body.failed);

  if (failed && razorpayOrderId) {
    await query(
      "UPDATE orders SET payment_status='failed', updated_at=now() WHERE razorpay_order_id=$1 AND customer_id=$2 AND payment_status='pending'",
      [razorpayOrderId, customer.id]
    );
    return NextResponse.json({ ok: false, error: 'Payment was not completed. Your cart has been kept.' }, { status: 400 });
  }

  if (!verifyRazorpaySignature({ orderId: razorpayOrderId, paymentId: razorpayPaymentId, signature: razorpaySignature })) {
    return NextResponse.json({ error: 'Invalid payment signature.' }, { status: 400 });
  }

  const order = await transaction((db) => markOrderPaid(db, { razorpayOrderId, razorpayPaymentId }));
  if (!order || order.customer_id !== customer.id) {
    return NextResponse.json({ error: 'Order not found.' }, { status: 404 });
  }

  return NextResponse.json({ ok: true, orderNumber: order.order_number });
}
