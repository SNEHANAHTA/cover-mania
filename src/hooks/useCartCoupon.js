import { useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { setCoupon } from '../store/checkoutSlice';

// What a coupon takes off this subtotal: nothing below its minimum order, never more than the subtotal.
// Display only: the server works the discount out again when payment starts.
const couponDiscount = (coupon, subtotal) => {
  if (!coupon || subtotal < coupon.minOrder) return 0;
  const raw = coupon.type === 'percent' ? (subtotal * coupon.value) / 100 : coupon.value;
  return Math.round(Math.min(raw, subtotal) * 100) / 100;
};

// Asks the server about a code for this subtotal. Resolves to { coupon, error } where
// - coupon and no error: it can be used
// - coupon and error: it's real but the order is below its minimum
// - error only: it can't be used (unknown, expired, used up…); `offline` when the server couldn't be reached
const checkCode = async (code, subtotal, token) => {
  try {
    const response = await fetch('/api/coupons/check', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify({ code, subtotal }),
    });
    const data = await response.json().catch(() => ({}));
    if (response.ok) return { coupon: data.coupon || null, error: data.error || '' };
    return { coupon: null, error: data.error || 'Could not check this coupon. Please try again.', offline: response.status >= 500 };
  } catch {
    return { coupon: null, error: 'Could not check this coupon. Please try again.', offline: true };
  }
};

// The cart's coupon. apply(code) asks the server whether a typed or tapped code can be used, then
// applies it or sets `error`. The applied coupon is kept in the store (and in the browser, so a refresh
// keeps it), so checkout charges it. A coupon remembered from earlier is checked again once the cart loads.
export function useCartCoupon(subtotal) {
  const dispatch = useDispatch();
  const applied = useSelector((state) => state.checkout.coupon);
  const token = useSelector((state) => state.auth.token);
  const cartLoaded = useSelector((state) => state.cart.loaded);
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(false);
  // The remembered coupon is re-checked once per visit to the cart
  const rechecked = useRef(false);

  useEffect(() => {
    if (!applied || !cartLoaded || subtotal <= 0 || rechecked.current) return;
    rechecked.current = true;
    const { code } = applied;
    checkCode(code, subtotal, token).then((result) => {
      if (result.coupon) {
        dispatch(setCoupon(result.coupon)); // today's details; below its minimum it stays, with the shortfall shown
      } else if (!result.offline) {
        dispatch(setCoupon(null));
        setError(`Coupon ${code} was removed: ${result.error}`);
      }
    });
  }, [applied, cartLoaded, subtotal, token, dispatch]);

  const apply = async (rawCode) => {
    const code = rawCode.trim().toUpperCase();
    if (!code) return;
    setChecking(true);
    const result = await checkCode(code, subtotal, token);
    setChecking(false);
    if (result.error) {
      setError(result.error);
      if (!result.offline) dispatch(setCoupon(null));
      return;
    }
    rechecked.current = true;
    dispatch(setCoupon(result.coupon));
    setError('');
  };

  const remove = () => {
    dispatch(setCoupon(null));
    setError('');
  };

  return {
    applied,
    error,
    checking,
    apply,
    remove,
    discount: couponDiscount(applied, subtotal),
    // an applied coupon stops counting if items are removed and the order drops below its minimum
    shortfall: applied ? Math.max(0, applied.minOrder - subtotal) : 0,
  };
}
