import { useState } from 'react';
import { Form } from 'react-bootstrap';
import { X } from 'lucide-react';
import { useCartOffers } from '../../hooks/useStoreOptions';
import { formatPrice } from '../../utils/format';

// Code field plus the list of offers; offers the order is too small for show how much is missing.
// The typed code is local state, so typing doesn't re-render the rest of the cart.
function CouponPicker({ subtotal, error, checking, onApply }) {
  const [code, setCode] = useState('');
  const offers = useCartOffers();

  const handleSubmit = (e) => {
    e.preventDefault();
    onApply(code);
  };

  return (
    <>
      <Form className="cart-coupon-form" onSubmit={handleSubmit}>
        <input
          className="cart-coupon-input"
          placeholder="Enter coupon code"
          aria-label="Coupon code"
          value={code}
          onChange={(e) => setCode(e.target.value)}
        />
        <button type="submit" className="cart-coupon-apply" disabled={checking}>{checking ? 'Checking…' : 'Apply'}</button>
      </Form>
      {error && <p className="cart-coupon-error" role="alert">{error}</p>}
      {offers.length > 0 && <ul className="cart-offers">
        {offers.map((c) => {
          const locked = subtotal < c.minOrder;
          return (
            <li key={c.code} className={`cart-offer${locked ? ' is-locked' : ''}`}>
              <code>{c.code}</code>
              <span>{c.label}</span>
              {locked
                ? <button type="button" disabled>Add {formatPrice(c.minOrder - subtotal)}</button>
                : <button type="button" disabled={checking} onClick={() => onApply(c.code)}>Apply</button>}
            </li>
          );
        })}
      </ul>}
    </>
  );
}

// The summary's coupon section. `coupon` is the object from useCartCoupon.
export default function CartCoupon({ coupon, subtotal }) {
  const { applied, shortfall, error, checking, apply, remove } = coupon;

  if (!applied) return <CouponPicker subtotal={subtotal} error={error} checking={checking} onApply={apply} />;

  return (
    <div className="cart-coupon-applied">
      <div>
        <strong>{applied.code} {shortfall > 0 ? 'on hold' : 'applied'}</strong>
        {shortfall > 0 ? `Add ${formatPrice(shortfall)} more to use this coupon` : applied.label}
      </div>
      <button type="button" onClick={remove} aria-label="Remove coupon"><X size={16} /></button>
    </div>
  );
}
