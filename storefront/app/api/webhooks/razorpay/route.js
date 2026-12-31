import { NextResponse } from 'next/server';
import { transaction } from '../../../../lib/database.mjs';
import { verifyWebhookSignature, markOrderPaid } from '../../../../lib/ordering.mjs';

export async function POST(req) {
  const rawBody = await req.text();
  const signature = req.headers.get('x-razorpay-signature');
  if (!verifyWebhookSignature(rawBody, signature)) {
    return NextResponse.json({ error: 'Invalid webhook signature.' }, { status: 400 });
  }

  const event = JSON.parse(rawBody);
  if (event?.event === 'payment.captured') {
    const payment = event?.payload?.payment?.entity;
    if (payment?.order_id && payment?.id) {
      await transaction((db) =>
        markOrderPaid(db, {
          razorpayOrderId: payment.order_id,
          razorpayPaymentId: payment.id,
        })
      );
    }
  }
  return NextResponse.json({ received: true });
}
