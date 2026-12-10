import { useDispatch, useSelector } from 'react-redux';
import { updateCartItemAPI, removeCartItemAPI, updateQuantityLocal, removeFromCartLocal } from '../store/cartSlice';

// Quantity changes and removals for the cart line at `index`.
// A logged-in shopper's lines live on the server (they have a cartItemId); a guest cart lives only in the store.
export function useCartActions() {
  const dispatch = useDispatch();
  const token = useSelector((state) => state.auth.token);
  const cartItems = useSelector((state) => state.cart.items);

  const isServerLine = (item) => token && item.cartItemId;

  const updateQuantity = (index, newQty) => {
    if (newQty < 1) return;
    const item = cartItems[index];
    if (isServerLine(item)) {
      dispatch(updateCartItemAPI({ cartItemId: item.cartItemId, quantity: newQty }));
    } else {
      dispatch(updateQuantityLocal({ index, quantity: newQty }));
    }
  };

  const removeFromCart = (index) => {
    const item = cartItems[index];
    if (isServerLine(item)) {
      dispatch(removeCartItemAPI(item.cartItemId));
    } else {
      dispatch(removeFromCartLocal({ index }));
    }
  };

  return { updateQuantity, removeFromCart };
}
