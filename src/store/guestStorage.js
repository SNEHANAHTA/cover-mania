// A guest's cart and wishlist are kept in this browser (localStorage), so they survive a refresh.
// Once someone signs in, their account keeps them instead: syncCart / syncWishlist move the guest
// items into the account, and the copies saved here are cleared. Logging out starts an empty guest
// cart and wishlist again.

const CART_KEY = 'cm-guest-cart';
const WISHLIST_KEY = 'cm-guest-wishlist';

// Product fields the cart and wishlist never show; left out so the saved copy stays small
const HEAVY_FIELDS = [
  'descriptionHtml', 'shortDescription', 'specs', 'images', 'tags',
  'categoryIds', 'coverPrices', 'prices', 'coverTypes', 'sortOrder',
];

const slim = (item) => {
  const copy = { ...item };
  HEAVY_FIELDS.forEach((field) => delete copy[field]);
  return copy;
};

// Only while nobody is signed in; a signed-in shopper's cart and wishlist come from the server
const read = (key) => {
  try {
    if (localStorage.getItem('token')) return [];
    const list = JSON.parse(localStorage.getItem(key));
    return Array.isArray(list) ? list.filter((item) => item && item.id) : [];
  } catch {
    return [];
  }
};

const write = (key, list) => {
  try {
    if (list.length) localStorage.setItem(key, JSON.stringify(list.map(slim)));
    else localStorage.removeItem(key);
  } catch {
    // storage full or blocked: the guest's items just won't survive a refresh
  }
};

// Guest cart lines have no cartItemId (that's given by the server to a signed-in shopper's lines)
export const loadGuestCart = () => read(CART_KEY).filter((item) => !item.cartItemId);
export const loadGuestWishlist = () => read(WISHLIST_KEY);

// Called once by the store: saves the guest cart and wishlist whenever they change
export const persistGuestShopping = (store) => {
  let { cart: { items: cart }, wishlist: { items: wishlist }, auth: { token } } = store.getState();
  store.subscribe(() => {
    const state = store.getState();
    if (state.cart.items === cart && state.wishlist.items === wishlist && state.auth.token === token) return;
    ({ token } = state.auth);
    cart = state.cart.items;
    wishlist = state.wishlist.items;
    if (token) {
      write(CART_KEY, []);
      write(WISHLIST_KEY, []);
      return;
    }
    write(CART_KEY, cart.filter((item) => !item.cartItemId));
    write(WISHLIST_KEY, wishlist);
  });
};
