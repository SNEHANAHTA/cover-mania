import { configureStore } from '@reduxjs/toolkit';
import authReducer from './authSlice';
import productsReducer from './productsSlice';
import cartReducer from './cartSlice';
import wishlistReducer from './wishlistSlice';
import ordersReducer from './ordersSlice';
import addressesReducer from './addressSlice';
import checkoutReducer, { persistCheckout } from './checkoutSlice';
import adminReducer from './adminSlice';
import optionsReducer from './optionsSlice';
import { persistGuestShopping } from './guestStorage';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    products: productsReducer,
    cart: cartReducer,
    wishlist: wishlistReducer,
    orders: ordersReducer,
    addresses: addressesReducer,
    checkout: checkoutReducer,
    admin: adminReducer,
    options: optionsReducer,
  },
});

persistCheckout(store);
persistGuestShopping(store);
