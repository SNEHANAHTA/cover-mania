import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';

const API_URL = '/api/admin';

const getHeaders = (getState) => ({
  'Content-Type': 'application/json',
  'Authorization': `Bearer ${getState().auth.token}`
});

export const fetchAdminStats = createAsyncThunk('admin/fetchStats', async (_, { getState, rejectWithValue }) => {
  try {
    const response = await fetch(`${API_URL}/stats`, { headers: getHeaders(getState) });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Could not fetch stats');
    return data;
  } catch (err) {
    return rejectWithValue(err.message);
  }
});

export const fetchAdminOrders = createAsyncThunk('admin/fetchOrders', async (_, { getState, rejectWithValue }) => {
  try {
    const response = await fetch(`${API_URL}/orders`, { headers: getHeaders(getState) });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Could not fetch orders');
    return data;
  } catch (err) {
    return rejectWithValue(err.message);
  }
});

export const updateOrderStatus = createAsyncThunk('admin/updateOrderStatus', async ({ orderId, status }, { dispatch, getState, rejectWithValue }) => {
  try {
    const response = await fetch(`${API_URL}/orders/${orderId}/status`, {
      method: 'PUT',
      headers: getHeaders(getState),
      body: JSON.stringify({ status })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Could not update order status');
    dispatch(fetchAdminStats()); // the sidebar's "to ship" count
    return data;
  } catch (err) {
    return rejectWithValue(err.message);
  }
});

const adminSlice = createSlice({
  name: 'admin',
  initialState: {
    stats: null,
    statsLoading: false,
    orders: [],
    ordersLoading: false,
    error: null,
  },
  reducers: {
    // An order saved on its detail page: the list shows the new version
    orderSaved(state, action) {
      const i = state.orders.findIndex((o) => o.id === action.payload.id);
      if (i !== -1) state.orders[i] = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchAdminStats.pending, (state) => { state.statsLoading = true; })
      .addCase(fetchAdminStats.fulfilled, (state, action) => { state.statsLoading = false; state.stats = action.payload; })
      .addCase(fetchAdminStats.rejected, (state, action) => { state.statsLoading = false; state.error = action.payload; })
      .addCase(fetchAdminOrders.pending, (state) => { state.ordersLoading = true; })
      .addCase(fetchAdminOrders.fulfilled, (state, action) => { state.ordersLoading = false; state.orders = action.payload; })
      .addCase(fetchAdminOrders.rejected, (state, action) => { state.ordersLoading = false; state.error = action.payload; })
      .addCase(updateOrderStatus.fulfilled, (state, action) => {
        const i = state.orders.findIndex((o) => o.id === action.payload.id);
        if (i !== -1) state.orders[i] = action.payload;
      });
  }
});

export const { orderSaved } = adminSlice.actions;

export default adminSlice.reducer;
