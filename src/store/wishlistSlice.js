import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { loadGuestWishlist } from './guestStorage';

const API_URL = '/api/wishlist';

const getHeaders = (getState) => {
    const token = getState().auth.token;
    return {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
    };
};

// A signed-in shopper's wishlist comes from the server; a guest's is the one kept in this browser
export const fetchWishlist = createAsyncThunk('wishlist/fetchWishlist', async (_, { getState, rejectWithValue }) => {
    if (!getState().auth.token) return getState().wishlist.items;
    try {
        const response = await fetch(API_URL, { headers: getHeaders(getState) });
        if (!response.ok) throw new Error('Fetch wishlist failed');
        return response.json();
    } catch (err) {
        return rejectWithValue(err.message);
    }
});

// Loads the wishlist for whoever is signed in. Right after a guest logs in, what they saved as a
// guest is first added to their account (the server ignores ones already there).
export const syncWishlist = createAsyncThunk('wishlist/syncWishlist', async (_, { getState, dispatch }) => {
    const { auth: { token }, wishlist: { items } } = getState();
    if (token && items.length) {
        await Promise.all(items.map((item) =>
            fetch(API_URL, {
                method: 'POST',
                headers: getHeaders(getState),
                body: JSON.stringify({ product_id: item.id })
            }).catch(() => {
                // The account's wishlist still loads below; only this item is missed
            })
        ));
    }
    return dispatch(fetchWishlist());
});

export const toggleWishlistAPI = createAsyncThunk('wishlist/toggleWishlistAPI', async (product, { getState, rejectWithValue, dispatch }) => {
    if(!getState().auth.token) {
        return product; // fallback to local
    }
    const state = getState();
    const exists = state.wishlist.items.find(item => item.id === product.id);
    try {
        if (exists) {
            const response = await fetch(`${API_URL}/${product.id}`, { method: 'DELETE', headers: getHeaders(getState) });
            if (!response.ok) throw new Error('Remove wishlist failed');
        } else {
            const response = await fetch(API_URL, {
                method: 'POST',
                headers: getHeaders(getState),
                body: JSON.stringify({ product_id: product.id })
            });
            if (!response.ok) throw new Error('Add wishlist failed');
        }
        dispatch(fetchWishlist());
        return { success: true };
    } catch (err) {
        return rejectWithValue(err.message);
    }
});


const wishlistSlice = createSlice({
  name: 'wishlist',
  initialState: {
    // A guest's wishlist survives a refresh (see guestStorage.js)
    items: loadGuestWishlist(),
    isOpen: false,
    loading: false
  },
  reducers: {
    toggleWishlistDrawer(state, action) {
        state.isOpen = action.payload !== undefined ? action.payload : !state.isOpen;
    },
    toggleWishlistLocal(state, action) {
        const product = action.payload;
        const exists = state.items.find(item => item.id === product.id);
        if (exists) {
            state.items = state.items.filter(item => item.id !== product.id);
        } else {
            state.items.push(product);
        }
    }
  },
  extraReducers: (builder) => {
    builder
        .addCase(fetchWishlist.fulfilled, (state, action) => { state.items = action.payload; })
        .addCase(toggleWishlistAPI.fulfilled, (state, action) => {
            if(!action.payload.success) {
                // local fallback
                const product = action.payload;
                const exists = state.items.find(item => item.id === product.id);
                if (exists) {
                    state.items = state.items.filter(item => item.id !== product.id);
                } else {
                    state.items.push(product);
                }
            }
        })
        // Logging out: the account's wishlist stays on the server, this browser starts empty
        .addMatcher((action) => action.type === 'auth/logout', (state) => { state.items = []; });
  }
});

export const { toggleWishlistDrawer, toggleWishlistLocal } = wishlistSlice.actions;
export const selectWishlistCount = (state) => state.wishlist.items.length;
export default wishlistSlice.reducer;
