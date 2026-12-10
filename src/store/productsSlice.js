import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { deleteCategory } from './optionsSlice';

const API_URL = '/api/products';
const ADMIN_API_URL = '/api/admin/products';

const getHeaders = (getState) => ({
  'Content-Type': 'application/json',
  'Authorization': `Bearer ${getState().auth.token}`
});

export const fetchProducts = createAsyncThunk('products/fetchProducts', async () => {
    const response = await fetch(API_URL);
    if (!response.ok) throw new Error('Could not fetch products');
    return response.json();
});

export const createProductAdmin = createAsyncThunk('products/createProductAdmin', async (productData, { getState, rejectWithValue }) => {
  try {
    const response = await fetch(ADMIN_API_URL, {
      method: 'POST',
      headers: getHeaders(getState),
      body: JSON.stringify(productData)
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Could not create product');
    return data;
  } catch (err) {
    return rejectWithValue(err.message);
  }
});

export const updateProductAdmin = createAsyncThunk('products/updateProductAdmin', async ({ id, ...productData }, { getState, rejectWithValue }) => {
  try {
    const response = await fetch(`${ADMIN_API_URL}/${id}`, {
      method: 'PUT',
      headers: getHeaders(getState),
      body: JSON.stringify(productData)
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Could not update product');
    return data;
  } catch (err) {
    return rejectWithValue(err.message);
  }
});

// One change to many products: { ids, action: 'addCategory' | 'removeCategory' | 'setDiscount' | 'setTopDrop' | 'delete',
// categoryId?, discount?, value? }. Resolves to { products } (the changed rows) or { deleted: ids }.
export const bulkUpdateProducts = createAsyncThunk('products/bulkUpdateProducts', async (change, { getState, rejectWithValue }) => {
  try {
    const response = await fetch(`${ADMIN_API_URL}/bulk`, {
      method: 'POST',
      headers: getHeaders(getState),
      body: JSON.stringify(change)
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Could not update the products');
    return data;
  } catch (err) {
    return rejectWithValue(err.message);
  }
});

export const deleteProductAdmin = createAsyncThunk('products/deleteProductAdmin', async (id, { getState, rejectWithValue }) => {
  try {
    const response = await fetch(`${ADMIN_API_URL}/${id}`, {
      method: 'DELETE',
      headers: getHeaders(getState)
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Could not delete product');
    return id;
  } catch (err) {
    return rejectWithValue(err.message);
  }
});

const productsSlice = createSlice({
  name: 'products',
  initialState: {
    items: [],
    loading: false,
    // true once the first fetch has finished (either way), so pages can tell "loading" from "empty"
    loaded: false,
    error: null,
    saving: false,
    saveError: null,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
        .addCase(fetchProducts.pending, (state) => { state.loading = true; state.error = null; })
        .addCase(fetchProducts.fulfilled, (state, action) => { state.loading = false; state.loaded = true; state.items = action.payload; })
        .addCase(fetchProducts.rejected, (state, action) => { state.loading = false; state.loaded = true; state.error = action.error.message; })
        .addCase(createProductAdmin.pending, (state) => { state.saving = true; state.saveError = null; })
        .addCase(createProductAdmin.fulfilled, (state, action) => { state.saving = false; state.items.unshift(action.payload); })
        .addCase(createProductAdmin.rejected, (state, action) => { state.saving = false; state.saveError = action.payload; })
        .addCase(updateProductAdmin.pending, (state) => { state.saving = true; state.saveError = null; })
        .addCase(updateProductAdmin.fulfilled, (state, action) => {
          state.saving = false;
          const i = state.items.findIndex(p => p.id === action.payload.id);
          if (i !== -1) state.items[i] = action.payload;
        })
        .addCase(updateProductAdmin.rejected, (state, action) => { state.saving = false; state.saveError = action.payload; })
        .addCase(deleteProductAdmin.fulfilled, (state, action) => {
          state.items = state.items.filter(p => p.id !== action.payload);
        })
        .addCase(bulkUpdateProducts.fulfilled, (state, action) => {
          const { deleted, products } = action.payload;
          if (deleted) {
            const gone = new Set(deleted);
            state.items = state.items.filter((p) => !gone.has(p.id));
          }
          for (const product of products || []) {
            const i = state.items.findIndex((p) => p.id === product.id);
            if (i !== -1) state.items[i] = product;
          }
        })
        // The server takes a deleted category off its products; do the same here
        .addCase(deleteCategory.fulfilled, (state, action) => {
          state.items.forEach((p) => {
            if (p.categoryIds?.includes(action.payload)) p.categoryIds = p.categoryIds.filter((id) => id !== action.payload);
          });
        });
  }
});

export default productsSlice.reducer;
