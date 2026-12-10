import { Tag, Truck } from 'lucide-react';
import { formatPrice } from '../../utils/format';

// Payment step sidebar: what's being bought and what it costs, as the server priced it
export default function CheckoutOrderSummary({ items, subtotal, discount = 0, couponCode, shippingFee, total }) {
  const freeShipping = shippingFee === 0;

  return (
    <div className="order-card cart-summary-sticky">
      <h5 className="fw-bold text-uppercase mb-4">Order Summary</h5>

      <div className="d-flex flex-column gap-2 mb-3">
        {items.map((item, i) => (
          <div key={item.cartItemId || i} className="small fw-bold">
            <div className="d-flex justify-content-between gap-2">
              <span className="text-truncate">{item.title} &times; {item.quantity}</span>
              {item.unitPrice !== undefined && <span className="flex-shrink-0">{formatPrice(item.unitPrice * item.quantity)}</span>}
            </div>
            <div className="text-secondary fw-normal checkout-item-meta">
              {item.model} · {item.coverType}
            </div>
          </div>
        ))}
      </div>

      <div className="d-flex flex-column gap-2 border-top border-dark border-2 pt-3">
        <div className="d-flex justify-content-between fw-bold">
          <span>Subtotal</span>
          {/* "₹" and the amount stay separate text nodes here, as before: one merged string kerns 1/64px differently */}
          <span>₹{subtotal.toFixed(2)}</span>
        </div>
        {discount > 0 && (
          <div className="d-flex justify-content-between fw-bold">
            <span className="d-flex align-items-center gap-1"><Tag size={16} /> Coupon {couponCode}</span>
            <span className="checkout-good">&minus;{formatPrice(discount)}</span>
          </div>
        )}
        <div className="d-flex justify-content-between fw-bold">
          <span className="d-flex align-items-center gap-1"><Truck size={16} /> Shipping</span>
          <span className={freeShipping ? 'checkout-good' : undefined}>
            {freeShipping ? 'FREE' : formatPrice(shippingFee)}
          </span>
        </div>
      </div>

      <div className="checkout-total d-flex justify-content-between fw-bold border-top border-dark border-3 mt-3 pt-3">
        <span>Total</span>
        <span className="checkout-total-value">₹{total.toFixed(2)}</span>
      </div>
    </div>
  );
}
