import { Link } from 'react-router-dom';
import { Lock, RotateCcw, ShieldCheck, Tag, Truck } from 'lucide-react';
import CartCoupon from './CartCoupon';
import { formatPrice } from '../../utils/format';

// Order summary sidebar: coupon, price lines, total and the checkout button.
// checkoutRef lets the page watch whether the checkout button is on screen (see CartMobileBar).
export default function CartSummary({ count, subtotal, shippingFee, total, coupon, checkoutLabel, onCheckout, checkoutRef }) {
  const { applied, discount } = coupon;

  return (
    <aside className="cart-summary" aria-label="Order summary">
      <h2>Order Summary</h2>

      <div className="cart-label"><Tag size={14} /> Coupon</div>
      <CartCoupon coupon={coupon} subtotal={subtotal} />

      <dl className="cart-lines">
        <div>
          <dt>Subtotal ({count} {count === 1 ? 'item' : 'items'})</dt>
          <dd>{formatPrice(subtotal)}</dd>
        </div>
        {discount > 0 && (
          <div className="is-good">
            <dt>Discount ({applied.code})</dt>
            <dd>&minus;{formatPrice(discount)}</dd>
          </div>
        )}
        <div className={shippingFee === 0 ? 'is-good' : ''}>
          <dt>Shipping</dt>
          <dd>{shippingFee === 0 ? 'FREE' : formatPrice(shippingFee)}</dd>
        </div>
      </dl>

      <div className="cart-total">
        <span>Total</span>
        <strong>{formatPrice(total)}</strong>
      </div>

      {discount > 0 && <p className="cart-saving">🎉 You&apos;re saving {formatPrice(discount)} on this order</p>}

      <button type="button" className="cart-checkout" ref={checkoutRef} onClick={onCheckout}>
        <Lock size={17} /> {checkoutLabel}
      </button>

      <ul className="cart-trust">
        <li><ShieldCheck size={16} /> 100% secure checkout</li>
        <li><Truck size={16} /> Delivers in 3–7 working days</li>
        <li><RotateCcw size={16} /> <span>Easy returns · <Link to="/refund" className="text-reset">Refund policy</Link></span></li>
      </ul>
    </aside>
  );
}
