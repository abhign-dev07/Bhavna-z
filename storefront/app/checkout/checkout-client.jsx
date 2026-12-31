'use client';
import { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Script from 'next/script';
import { price } from '../../lib/ui';

export function CheckoutClient({ items, summary, buyNow, initial }) {
  const router = useRouter();
  const [form, setForm] = useState(initial);
  const [paymentMethod, setPaymentMethod] = useState('razorpay');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const idempotencyKey = useMemo(() => crypto.randomUUID(), []);

  function update(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          paymentMethod,
          buyNow,
          idempotencyKey,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Unable to place order.');
        setBusy(false);
        return;
      }

      if (data.paymentMethod === 'cod') {
        router.push(`/orders/${data.orderNumber}`);
        return;
      }

      if (!window.Razorpay) {
        setError('Payment gateway is still loading. Please try again.');
        setBusy(false);
        return;
      }

      const rzp = new window.Razorpay({
        key: data.razorpayKeyId,
        amount: data.totalRupees * 100,
        currency: 'INR',
        name: "Bhavna'z",
        description: `Order ${data.orderNumber}`,
        order_id: data.razorpayOrderId,
        prefill: {
          name: form.name,
          email: form.email,
          contact: form.phone,
        },
        handler: async function (response) {
          const verifyRes = await fetch('/api/checkout/verify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(response),
          });
          const verifyData = await verifyRes.json();
          if (verifyRes.ok && verifyData.orderNumber) {
            router.push(`/orders/${verifyData.orderNumber}`);
          } else {
            setError(verifyData.error || 'Payment verification failed.');
            setBusy(false);
          }
        },
        modal: {
          ondismiss: async function () {
            await fetch('/api/checkout/verify', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ razorpay_order_id: data.razorpayOrderId, failed: true }),
            });
            setError('Payment was cancelled. Your cart has been kept.');
            setBusy(false);
          },
        },
      });
      rzp.on('payment.failed', async function () {
        await fetch('/api/checkout/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ razorpay_order_id: data.razorpayOrderId, failed: true }),
        });
        setError('Payment failed. Your cart has been kept.');
        setBusy(false);
      });
      rzp.open();
    } catch {
      setError('Unable to process checkout. Please try again.');
      setBusy(false);
    }
  }

  return (
    <>
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />
      <div className="story">
        <form onSubmit={handleSubmit} className="auth-form">
          {error && <p className="notice" role="alert">{error}</p>}
          <label>Full name <input required value={form.name} onChange={(e) => update('name', e.target.value)} /></label>
          <label>Phone (10-digit Indian mobile) <input required pattern="[6-9][0-9]{9}" maxLength={10} value={form.phone} onChange={(e) => update('phone', e.target.value)} /></label>
          <label>Email <input type="email" required value={form.email} onChange={(e) => update('email', e.target.value)} /></label>
          <label>Address <input required value={form.address} onChange={(e) => update('address', e.target.value)} /></label>
          <label>City <input required value={form.city} onChange={(e) => update('city', e.target.value)} /></label>
          <label>State <input required value={form.state} onChange={(e) => update('state', e.target.value)} /></label>
          <label>PIN code (6 digits) <input required pattern="[0-9]{6}" maxLength={6} value={form.pinCode} onChange={(e) => update('pinCode', e.target.value)} /></label>

          <fieldset style={{ border: '1px solid var(--gold)', padding: '14px' }}>
            <legend>Payment method</legend>
            <label style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '8px' }}>
              <input type="radio" name="paymentMethod" value="razorpay" checked={paymentMethod === 'razorpay'} onChange={() => setPaymentMethod('razorpay')} />
              <span>UPI / Cards (Razorpay)</span>
            </label>
            <label style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              <input type="radio" name="paymentMethod" value="cod" disabled={!summary.codAllowed} checked={paymentMethod === 'cod'} onChange={() => setPaymentMethod('cod')} />
              <span>Cash on Delivery (COD){!summary.codAllowed ? ` — Unavailable above ${price(summary.codLimit)}` : ''}</span>
            </label>
          </fieldset>

          <button type="submit" disabled={busy}>
            {busy ? 'Processing…' : paymentMethod === 'cod' ? 'Place COD order' : 'Pay now'}
          </button>
        </form>

        <aside style={{ background: 'var(--cream)', padding: '24px', border: '1px solid var(--gold)' }}>
          <h2>Order summary</h2>
          {items.map((item) => (
            <p key={`${item.product}-${item.size}-${item.colour}`} className="subtle">
              {item.name} ({item.size}, {item.colour}) × {item.quantity} — {price(item.price_rupees * item.quantity)}
            </p>
          ))}
          <p>Subtotal: <strong>{price(summary.subtotal)}</strong></p>
          {summary.discount > 0 && <p>First-order discount: <strong>−{price(summary.discount)}</strong></p>}
          <p>Delivery charge: <strong>{summary.delivery === 0 ? 'Free' : price(summary.delivery)}</strong></p>
          <p style={{ fontSize: '20px', borderTop: '1px solid var(--gold)', paddingTop: '12px' }}>
            Total: <strong>{price(summary.total)}</strong>
          </p>
          <p className="subtle">
            Delivery charge: {summary.baseDelivery === 0 ? '₹0' : price(summary.baseDelivery)}, free above {summary.freeAbove != null ? price(summary.freeAbove) : '—'}.
          </p>
          <p className="subtle">
            COD allowed up to: {summary.codLimit != null ? price(summary.codLimit) : 'no limit'}.
          </p>
        </aside>
      </div>
    </>
  );
}
