import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { loadGuestCart } from './guestStorage';

const API_URL = '/api/cart';

const getHeaders = (getState) => {
    const token = getState().auth.token;
    return {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
    };
};

export const fetchCart = createAsyncThunk('cart/fetchCart', async (_, { getState, rejectWithValue }) => {
    // A guest's cart is the one kept in this browser (see guestStorage.js)
    if (!getState().auth.token) return getState().cart.items.filter((item) => !item.cartItemId);
    try {
        const response = await fetch(API_URL, { headers: getHeaders(getState) });
        if (!response.ok) throw new Error('Fetch cart failed');
        return response.json();
    } catch (err) {
        return rejectWithValue(err.message);
    }
});

// Loads the cart for whoever is signed in. Right after a guest logs in, the lines they added as a
// guest (kept only in the browser, no cartItemId) are first moved into their account.
export const syncCart = createAsyncThunk('cart/syncCart', async (_, { getState, dispatch }) => {
    const { auth: { token }, cart: { items } } = getState();
    const guestLines = items.filter((item) => !item.cartItemId);
    if (token && guestLines.length) {
        try {
            await fetch(`${API_URL}/merge`, {
                method: 'POST',
                headers: getHeaders(getState),
                body: JSON.stringify({
                    items: guestLines.map(({ id, title, quantity, brand, model, coverType }) => ({ id, title, quantity, brand, model, coverType })),
                }),
            });
        } catch {
            // The server cart still loads below; the guest lines are lost only if the merge failed
        }
    }
    return dispatch(fetchCart());
});

export const addToCartAPI = createAsyncThunk('cart/addToCartAPI', async (itemData, { getState, rejectWithValue, dispatch }) => {
    if(!getState().auth.token) {
        // Fallback for guest mode: just add to local state
        return itemData;
    }
    try {
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: getHeaders(getState),
            body: JSON.stringify(itemData)
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.error || 'Add to cart failed');
        // Simply re-fetch the entire cart to be safe and in sync
        dispatch(fetchCart());
        return data;
    } catch (err) {
        return rejectWithValue(err.message);
    }
});

export const updateCartItemAPI = createAsyncThunk('cart/updateCartItemAPI', async ({ cartItemId, quantity }, { getState, rejectWithValue, dispatch }) => {
    try {
        const response = await fetch(`${API_URL}/${cartItemId}`, {
            method: 'PUT',
            headers: getHeaders(getState),
            body: JSON.stringify({ quantity })
        });
        if (!response.ok) throw new Error('Update cart failed');
        const data = await response.json();
        dispatch(fetchCart());
        return data;
    } catch (err) {
        return rejectWithValue(err.message);
    }
});

export const removeCartItemAPI = createAsyncThunk('cart/removeCartItemAPI', async (cartItemId, { getState, rejectWithValue, dispatch }) => {
    try {
        const response = await fetch(`${API_URL}/${cartItemId}`, {
            method: 'DELETE',
            headers: getHeaders(getState)
        });
        if (!response.ok) throw new Error('Remove cart failed');
        const data = await response.json();
        dispatch(fetchCart());
        return data;
    } catch (err) {
        return rejectWithValue(err.message);
    }
});


const cartSlice = createSlice({
  name: 'cart',
  initialState: {
    // A guest's cart survives a refresh (see guestStorage.js); a signed-in shopper's loads from the server
    items: loadGuestCart(),
    isOpen: false,
    loading: false,
    // false until the cart has been fetched once (right after a page load it's still empty)
    loaded: false
  },
  reducers: {
    toggleCart(state, action) {
        state.isOpen = action.payload !== undefined ? action.payload : !state.isOpen;
    },
    // local fallback reducers
    addToCartLocal(state, action) {
        const product = action.payload;
        const exists = state.items.find(item => item.id === product.id && item.brand === product.brand && item.model === product.model && item.coverType === product.coverType);
        if (exists) {
            exists.quantity += (product.quantity || 1);
        } else {
            state.items.push({ ...product, quantity: product.quantity || 1 });
        }
        state.isOpen = true; // Open cart on add
    },
    removeFromCartLocal(state, action) {
        state.items = state.items.filter((_, i) => i !== action.payload.index);
    },
    updateQuantityLocal(state, action) {
        const { index, quantity } = action.payload;
        if (state.items[index]) {
            state.items[index].quantity = quantity;
        }
    }
  },
  extraReducers: (builder) => {
    builder
        .addCase(fetchCart.pending, (state) => { state.loading = true; })
        .addCase(fetchCart.fulfilled, (state, action) => { state.loading = false; state.loaded = true; state.items = action.payload; })
        .addCase(fetchCart.rejected, (state) => { state.loading = false; state.loaded = true; })
        // For add via API
        .addCase(addToCartAPI.pending, (state) => { state.loading = true; state.isOpen = true; })
        .addCase(addToCartAPI.fulfilled, (state, action) => { 
            state.loading = false; 
            // If it's the guest fallback it returns the item
            if(!action.payload.success) {
                const product = action.payload;
                const exists = state.items.find(item => item.id === product.id && item.brand === product.brand && item.model === product.model && item.coverType === product.coverType);
                if (exists) {
                    exists.quantity += (product.quantity || 1);
                } else {
                    state.items.push({ ...product, quantity: product.quantity || 1 });
                }
            }
        })
        // Logging out: the account's cart stays on the server, this browser starts empty
        .addMatcher((action) => action.type === 'auth/logout', (state) => { state.items = []; });
  }
});

export const { toggleCart, addToCartLocal, removeFromCartLocal, updateQuantityLocal } = cartSlice.actions;

// Shared helper: a cart/order item's priceRange is stored as a single unit price (e.g. "₹299.00")
export const parseUnitPrice = (priceRange) => {
    const priceStr = (priceRange || "0").split(' – ')[0].replace('₹', '').replace(',', '');
    return parseFloat(priceStr) || 0;
};

// Derived Reselectors
export const selectCartTotal = (state) => state.cart.items.reduce((total, item) => {
    return total + (parseUnitPrice(item.priceRange) * (item.quantity || 1));
}, 0);
export const selectCartCount = (state) => state.cart.items.reduce((count, item) => count + (item.quantity || 1), 0);

export default cartSlice.reducer;

// True once the cart has loaded and isn't reloading: only then does a count of 0 mean it's empty
export const selectCartReady = (state) => state.cart.loaded && !state.cart.loading;
