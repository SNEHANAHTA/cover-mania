import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';

const API_URL = '/api/addresses';

const getHeaders = (getState) => ({
  'Content-Type': 'application/json',
  'Authorization': `Bearer ${getState().auth.token}`
});

export const fetchAddresses = createAsyncThunk('addresses/fetchAddresses', async (_, { getState, rejectWithValue }) => {
  if (!getState().auth.token) return [];
  try {
    const response = await fetch(API_URL, { headers: getHeaders(getState) });
    if (!response.ok) throw new Error('Could not fetch addresses');
    return await response.json();
  } catch (err) {
    return rejectWithValue(err.message);
  }
});

export const createAddress = createAsyncThunk('addresses/createAddress', async (addressData, { getState, rejectWithValue }) => {
  try {
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: getHeaders(getState),
      body: JSON.stringify(addressData)
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Could not save address');
    return data;
  } catch (err) {
    return rejectWithValue(err.message);
  }
});

export const updateAddress = createAsyncThunk('addresses/updateAddress', async ({ id, ...addressData }, { getState, rejectWithValue }) => {
  try {
    const response = await fetch(`${API_URL}/${id}`, {
      method: 'PUT',
      headers: getHeaders(getState),
      body: JSON.stringify(addressData)
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Could not update address');
    return data;
  } catch (err) {
    return rejectWithValue(err.message);
  }
});

export const deleteAddress = createAsyncThunk('addresses/deleteAddress', async (addressId, { getState, rejectWithValue }) => {
  try {
    const response = await fetch(`${API_URL}/${addressId}`, {
      method: 'DELETE',
      headers: getHeaders(getState)
    });
    if (!response.ok) throw new Error('Could not delete address');
    return addressId;
  } catch (err) {
    return rejectWithValue(err.message);
  }
});

const addressSlice = createSlice({
  name: 'addresses',
  initialState: {
    items: [],
    loading: false,
    saving: false,
    error: null,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchAddresses.pending, (state) => { state.loading = true; })
      .addCase(fetchAddresses.fulfilled, (state, action) => { state.loading = false; state.items = action.payload; })
      .addCase(fetchAddresses.rejected, (state, action) => { state.loading = false; state.error = action.payload; })
      .addCase(createAddress.pending, (state) => { state.saving = true; state.error = null; })
      .addCase(createAddress.fulfilled, (state, action) => {
        state.saving = false;
        if (action.payload.is_default) {
          state.items.forEach(a => { a.is_default = false; });
        }
        state.items.unshift(action.payload);
      })
      .addCase(createAddress.rejected, (state, action) => { state.saving = false; state.error = action.payload; })
      .addCase(updateAddress.pending, (state) => { state.saving = true; state.error = null; })
      .addCase(updateAddress.fulfilled, (state, action) => {
        state.saving = false;
        if (action.payload.is_default) {
          state.items.forEach(a => { a.is_default = false; });
        }
        const i = state.items.findIndex(a => a.id === action.payload.id);
        if (i !== -1) state.items[i] = action.payload;
      })
      .addCase(updateAddress.rejected, (state, action) => { state.saving = false; state.error = action.payload; })
      .addCase(deleteAddress.fulfilled, (state, action) => {
        state.items = state.items.filter(a => a.id !== action.payload);
      });
  }
});

export default addressSlice.reducer;
