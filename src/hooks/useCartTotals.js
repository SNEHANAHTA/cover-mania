import { useSelector } from 'react-redux';
import { selectCartCount, selectCartTotal } from '../store/cartSlice';
import { useStoreSettings } from './useStoreOptions';

// The cart lines and the numbers the cart and checkout pages show (before any coupon).
export function useCartTotals() {
  const items = useSelector((state) => state.cart.items);
  const count = useSelector(selectCartCount);
  const subtotal = useSelector(selectCartTotal);
  const { shippingFee, freeShippingOver } = useStoreSettings();

  const freeShipping = subtotal >= freeShippingOver;

  return {
    items,
    count,
    subtotal,
    freeShipping,
    shippingFee: freeShipping ? 0 : shippingFee,
    // how much more unlocks free shipping, and how far along the bar is (0-100)
    toFreeShipping: freeShippingOver - subtotal,
    freeShippingProgress: freeShippingOver > 0 ? Math.min(100, (subtotal / freeShippingOver) * 100) : 100,
  };
}
