import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { fetchCart } from './cartSlice';
import { fetchOrders } from './ordersSlice';

const API_URL = '/api/payments';

// The coupon applied in the cart (kept in this browser) and the address picked at checkout (kept in
// this tab) survive a page refresh. Both are only a convenience: the server checks them again before charging.
const COUPON_KEY = 'cm-coupon';
const ADDRESS_KEY = 'cm-checkout-address';

const readSaved = (storage, key) => {
  try {
    return JSON.parse(storage.getItem(key));
  } catch {
    return null;
  }
};

const writeSaved = (storage, key, value) => {
  try {
    if (value) storage.setItem(key, JSON.stringify(value));
    else storage.removeItem(key);
  } catch {
    // storage full or blocked: the value just won't survive a refresh
  }
};

const savedCoupon = () => {
  const coupon = readSaved(localStorage, COUPON_KEY);
  return coupon && typeof coupon.code === 'string' ? coupon : null;
};

// A saved address only counts while someone is signed in
const savedAddress = () => {
  const address = localStorage.getItem('token') ? readSaved(sessionStorage, ADDRESS_KEY) : null;
  return address && typeof address === 'object' ? address : null;
};

// Called once by the store: saves the coupon and address whenever they change, and forgets the
// address on logout
export const persistCheckout = (store) => {
  let { coupon, address } = store.getState().checkout;
  store.subscribe(() => {
    const { checkout, auth } = store.getState();
    if (checkout.coupon !== coupon) {
      coupon = checkout.coupon;
      writeSaved(localStorage, COUPON_KEY, coupon);
    }
    if (checkout.address !== address || (!auth.token && address)) {
      address = auth.token ? checkout.address : null;
      writeSaved(sessionStorage, ADDRESS_KEY, address);
    }
  });
};

const getHeaders = (getState) => ({
  'Content-Type': 'application/json',
  'Authorization': `Bearer ${getState().auth.token}`
});

// The server prices the cart, applies the coupon and shipping, and opens a Razorpay order for that total
export const createRazorpayOrder = createAsyncThunk('checkout/createRazorpayOrder', async ({ couponCode, address }, { getState, rejectWithValue }) => {
  try {
    const response = await fetch(`${API_URL}/create-order`, {
      method: 'POST',
      headers: getHeaders(getState),
      body: JSON.stringify({ couponCode, address })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Could not start payment');
    return data;
  } catch (err) {
    return rejectWithValue(err.message);
  }
});

// What the payment page shows: the server's own lines, subtotal, coupon discount, shipping and total
export const fetchQuote = createAsyncThunk('checkout/fetchQuote', async (couponCode, { getState, rejectWithValue }) => {
  try {
    const response = await fetch('/api/checkout/quote', {
      method: 'POST',
      headers: getHeaders(getState),
      body: JSON.stringify({ couponCode })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Could not load your order total');
    return data;
  } catch (err) {
    return rejectWithValue(err.message);
  }
});

// Only Razorpay's ids and signature are sent: the order is built from what the server priced
export const verifyPayment = createAsyncThunk('checkout/verifyPayment', async (paymentResult, { getState, rejectWithValue, dispatch }) => {
  try {
    const response = await fetch(`${API_URL}/verify`, {
      method: 'POST',
      headers: getHeaders(getState),
      body: JSON.stringify(paymentResult)
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Payment verification failed');
    dispatch(fetchCart());
    dispatch(fetchOrders());
    return data;
  } catch (err) {
    return rejectWithValue(err.message);
  }
});

const checkoutSlice = createSlice({
  name: 'checkout',
  initialState: {
    address: savedAddress(),
    // The coupon applied in the cart: { code, type, value, minOrder, label }
    coupon: savedCoupon(),
    quote: null,
    quoteLoading: false,
    quoteError: null,
    razorpayOrder: null,
    creatingOrder: false,
    createOrderError: null,
    verifying: false,
    verifyError: null,
    completedOrder: null,
  },
  reducers: {
    setCheckoutAddress(state, action) {
      state.address = action.payload;
    },
    setCoupon(state, action) {
      state.coupon = action.payload;
    },
    clearCheckoutState(state) {
      state.address = null;
      state.coupon = null;
      state.quote = null;
      state.razorpayOrder = null;
      state.createOrderError = null;
      state.verifyError = null;
      state.completedOrder = null;
    }
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchQuote.pending, (state) => { state.quoteLoading = true; state.quoteError = null; })
      .addCase(fetchQuote.fulfilled, (state, action) => { state.quoteLoading = false; state.quote = action.payload; })
      .addCase(fetchQuote.rejected, (state, action) => { state.quoteLoading = false; state.quoteError = action.payload; })
      .addCase(createRazorpayOrder.pending, (state) => { state.creatingOrder = true; state.createOrderError = null; })
      .addCase(createRazorpayOrder.fulfilled, (state, action) => { state.creatingOrder = false; state.razorpayOrder = action.payload; })
      .addCase(createRazorpayOrder.rejected, (state, action) => { state.creatingOrder = false; state.createOrderError = action.payload; })
      .addCase(verifyPayment.pending, (state) => { state.verifying = true; state.verifyError = null; })
      // The order is placed: its coupon and address aren't carried into the next one
      .addCase(verifyPayment.fulfilled, (state, action) => {
        state.verifying = false;
        state.completedOrder = action.payload;
        state.coupon = null;
        state.address = null;
      })
      .addCase(verifyPayment.rejected, (state, action) => { state.verifying = false; state.verifyError = action.payload; });
  }
});

export const { setCheckoutAddress, setCoupon, clearCheckoutState } = checkoutSlice.actions;
export default checkoutSlice.reducer;
