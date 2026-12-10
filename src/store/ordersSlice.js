import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';

const API_URL = '/api/orders';

const getHeaders = (getState) => ({
  'Content-Type': 'application/json',
  'Authorization': `Bearer ${getState().auth.token}`
});

export const fetchOrders = createAsyncThunk('orders/fetchOrders', async (_, { getState, rejectWithValue }) => {
  if (!getState().auth.token) return [];
  try {
    const response = await fetch(API_URL, { headers: getHeaders(getState) });
    if (!response.ok) throw new Error('Could not fetch orders');
    return await response.json();
  } catch (err) {
    return rejectWithValue(err.message);
  }
});

const ordersSlice = createSlice({
  name: 'orders',
  initialState: {
    items: [],
    loading: false,
    error: null,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchOrders.pending, (state) => { state.loading = true; })
      .addCase(fetchOrders.fulfilled, (state, action) => { state.loading = false; state.items = action.payload; })
      .addCase(fetchOrders.rejected, (state, action) => { state.loading = false; state.error = action.payload; });
  }
});

export default ordersSlice.reducer;
