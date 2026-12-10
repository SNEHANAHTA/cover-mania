import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { toggleWishlistAPI, toggleWishlistDrawer } from '../store/wishlistSlice';
import { toggleCart } from '../store/cartSlice';
import { useCartActions } from './useCartActions';
import { RemoveFromCartModal, MovedToWishlistToast } from '../components/RemoveFromCartModal';

// Identifies a cart line even if items before it are removed while the popup is open
const cartKey = (item) => item.cartItemId ?? `${item.id}|${item.brand}|${item.model}|${item.coverType}`;

// Cart lines carry cart-only fields (and the chosen cover's price); the wishlist wants the plain product
const CART_ONLY_FIELDS = ['cartItemId', 'product_id', 'quantity', 'brand', 'model', 'coverType'];
const toWishlistProduct = (item) => Object.fromEntries(Object.entries(item).filter(([k]) => !CART_ONLY_FIELDS.includes(k)));

/**
 * Wraps cart removal in a confirmation popup offering "Move to wishlist" or "Remove".
 * Usage: const { requestRemove, confirmUI } = useRemoveFromCartConfirm();
 *        call requestRemove(index) instead of removing directly, and render {confirmUI}.
 */
export function useRemoveFromCartConfirm() {
  const dispatch = useDispatch();
  const { removeFromCart } = useCartActions();
  const cartItems = useSelector((state) => state.cart.items);
  const products = useSelector((state) => state.products.items);
  const wishlistItems = useSelector((state) => state.wishlist.items);

  const [open, setOpen] = useState(false);
  // the cart line the popup is asking about
  const [pending, setPending] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [showToast, setShowToast] = useState(false);

  const inWishlist = pending ? wishlistItems.some((w) => w.id === pending.id) : false;
  const currentIndex = () => (pending ? cartItems.findIndex((i) => cartKey(i) === cartKey(pending)) : -1);

  const requestRemove = (index) => {
    const item = cartItems[index];
    if (!item) return;
    setPending(item);
    setError('');
    setOpen(true);
  };

  const close = () => { if (!busy) setOpen(false); };

  const remove = () => {
    const index = currentIndex();
    if (index >= 0) removeFromCart(index);
    setOpen(false);
  };

  const moveToWishlist = async () => {
    // only add when missing: the wishlist action toggles, so calling it again would un-save the item
    if (!inWishlist) {
      setBusy(true);
      const product = products.find((p) => p.id === pending.id) || toWishlistProduct(pending);
      const result = await dispatch(toggleWishlistAPI(product));
      setBusy(false);
      if (toggleWishlistAPI.rejected.match(result)) {
        setError("Couldn't save it to your wishlist. Please try again.");
        return;
      }
    }
    const index = currentIndex();
    if (index >= 0) removeFromCart(index);
    setOpen(false);
    setShowToast(true);
  };

  const viewWishlist = () => {
    setShowToast(false);
    dispatch(toggleCart(false));
    dispatch(toggleWishlistDrawer(true));
  };

  const confirmUI = (
    <>
      <RemoveFromCartModal
        show={open}
        inWishlist={inWishlist}
        busy={busy}
        error={error}
        onClose={close}
        onRemove={remove}
        onMoveToWishlist={moveToWishlist}
      />
      <MovedToWishlistToast show={showToast} onClose={() => setShowToast(false)} onView={viewWishlist} />
    </>
  );

  return { requestRemove, confirmUI };
}
