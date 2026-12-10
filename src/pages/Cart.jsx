import { useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { ArrowRight } from 'lucide-react';
import CartEmpty from '../components/cart/CartEmpty';
import CartItem from '../components/cart/CartItem';
import CartMobileBar from '../components/cart/CartMobileBar';
import CartShippingBanner from '../components/cart/CartShippingBanner';
import CartSummary from '../components/cart/CartSummary';
import { useCartActions } from '../hooks/useCartActions';
import { useCartCoupon } from '../hooks/useCartCoupon';
import { useCartTotals } from '../hooks/useCartTotals';
import { useFreeShippingConfetti } from '../hooks/useFreeShippingConfetti';
import { useRemoveFromCartConfirm } from '../hooks/useRemoveFromCartConfirm';
import './Cart.css';

// Server cart lines have their own id; guest lines are unique per product + phone + cover
const lineKey = (item) => item.cartItemId || `${item.id}-${item.brand}-${item.model}-${item.coverType}`;

const Cart = () => {
  const navigate = useNavigate();
  const loggedIn = useSelector((state) => Boolean(state.auth.token));
  const { updateQuantity } = useCartActions();
  const { requestRemove, confirmUI } = useRemoveFromCartConfirm();
  const { items, count, subtotal, shippingFee, freeShipping, toFreeShipping, freeShippingProgress } = useCartTotals();
  const coupon = useCartCoupon(subtotal);
  const checkoutButtonRef = useRef(null);

  const hasItems = items.length > 0;
  const total = Math.max(0, subtotal - coupon.discount) + shippingFee;
  useFreeShippingConfetti(freeShipping && hasItems);

  // Guests log in first; the account page sends them on to checkout afterwards
  const goToCheckout = () => {
    if (loggedIn) navigate('/checkout');
    else navigate('/account', { state: { from: '/checkout' } });
  };

  if (!hasItems) {
    return (
      <div className="cart-page">
        <div className="cart-container">
          <CartEmpty />
        </div>
        {confirmUI}
      </div>
    );
  }

  return (
    <div className="cart-page">
      <div className="cart-container">
        <div className="cart-head">
          <h1 className="cart-title">
            <span className="cart-title-text">Your Cart</span>
            {/* number and word stay separate text nodes: one merged string kerns a fraction of a pixel differently */}
            <span className="cart-count">{count} {count === 1 ? 'item' : 'items'}</span>
          </h1>
          <Link to="/shop" className="cart-continue">Continue shopping <ArrowRight size={15} /></Link>
        </div>

        <div className="cart-layout">
          <div>
            <CartShippingBanner free={freeShipping} remaining={toFreeShipping} progress={freeShippingProgress} />
            <div className="cart-items">
              {items.map((item, index) => (
                <CartItem
                  key={lineKey(item)}
                  item={item}
                  onQuantityChange={(quantity) => updateQuantity(index, quantity)}
                  onRemove={() => requestRemove(index)}
                />
              ))}
            </div>
          </div>

          <CartSummary
            count={count}
            subtotal={subtotal}
            shippingFee={shippingFee}
            total={total}
            coupon={coupon}
            checkoutLabel={loggedIn ? 'Proceed to Checkout' : 'Log in to Checkout'}
            onCheckout={goToCheckout}
            checkoutRef={checkoutButtonRef}
          />
        </div>
      </div>

      <CartMobileBar
        total={total}
        checkoutLabel={loggedIn ? 'Checkout' : 'Log in to Checkout'}
        onCheckout={goToCheckout}
        watchRef={checkoutButtonRef}
      />

      {confirmUI}
    </div>
  );
};

export default Cart;
