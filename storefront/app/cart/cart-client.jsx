'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { price } from '../../lib/ui';

export function CartClient({ initialItems, summary, signedIn }) {
  const router = useRouter();
  const [items, setItems] = useState(initialItems);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');

  async function updateQty(id, quantity) {
    setBusyId(id);
    setError('');
    try {
      const res = await fetch('/api/cart', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, quantity }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Unable to update cart.');
        return;
      }
      if (quantity <= 0) {
        setItems((prev) => prev.filter((i) => i.id !== id));
      } else {
        setItems((prev) => prev.map((i) => (i.id === id ? { ...i, quantity } : i)));
      }
      router.refresh();
    } catch {
      setError('Unable to update cart.');
    } finally {
      setBusyId(null);
    }
  }

  if (items.length === 0) {
    return (
      <div>
        <p>Your cart is empty.</p>
        <a className="button" href="/shop">Browse garments</a>
      </div>
    );
  }

  return (
    <div className="story">
      <div>
        {error && <p className="notice" role="alert">{error}</p>}
        {items.map((item) => (
          <div key={item.id} style={{ display: 'flex', gap: '16px', paddingBlock: '16px', borderBottom: '1px solid var(--gold)', alignItems: 'center' }}>
            <img src={item.image} alt={item.name} style={{ width: '80px', height: '80px', objectFit: 'cover' }} />
            <div style={{ flex: 1 }}>
              <a href={`/garments/${item.product}`} className="text-link">{item.name}</a>
              <p className="subtle" style={{ margin: '4px 0' }}>Size: {item.size} · Colour: {item.colour}</p>
              <p style={{ margin: 0 }}>{price(item.price_rupees)}</p>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <button type="button" disabled={busyId === item.id} onClick={() => updateQty(item.id, item.quantity - 1)} aria-label="Decrease quantity">−</button>
              <span>{item.quantity}</span>
              <button type="button" disabled={busyId === item.id} onClick={() => updateQty(item.id, item.quantity + 1)} aria-label="Increase quantity">+</button>
              <button type="button" disabled={busyId === item.id} onClick={() => updateQty(item.id, 0)}>Remove</button>
            </div>
          </div>
        ))}
      </div>

      <aside style={{ background: 'var(--cream)', padding: '24px', border: '1px solid var(--gold)' }}>
        <h2>Price summary</h2>
        <p>Subtotal: <strong>{price(summary.subtotal)}</strong></p>
        {summary.discount > 0 && <p>First-order discount: <strong>−{price(summary.discount)}</strong></p>}
        <p>Delivery charge: <strong>{summary.delivery === 0 ? 'Free' : price(summary.delivery)}</strong></p>
        {summary.freeAbove != null && <p className="subtle">Free delivery above {price(summary.freeAbove)}</p>}
        <p style={{ fontSize: '20px', borderTop: '1px solid var(--gold)', paddingTop: '12px' }}>
          Total: <strong>{price(summary.total)}</strong>
        </p>
        <p className="subtle">
          COD allowed up to: {summary.codLimit != null ? price(summary.codLimit) : 'no limit'}
        </p>
        <a className="button" href={signedIn ? '/checkout' : '/login?next=/checkout'}>
          {signedIn ? 'Proceed to checkout' : 'Sign in to checkout'}
        </a>
      </aside>
    </div>
  );
}
