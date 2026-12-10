import { createAsyncThunk, createSelector, createSlice } from '@reduxjs/toolkit';
import {
  coverTypes, phoneBrands, phoneModels, COVER_PRICES, SHIPPING_FEE, FREE_SHIPPING_THRESHOLD,
} from '../utils/mockData';

// The admin-managed lists and settings from /api/options:
// - models: the phones shoppers can pick, [{ id, brand, name, coverTypes: ['Glass Cover', ...], available }]
// - categories: design categories for the Shop filter, [{ id, name, slug, coverTypes }]; coverTypes null = any
//   type, otherwise the only types the category's designs are made in (e.g. Transparent: ['Soft Cover'])
// - settings: { coverPrices, shippingFee, freeShippingOver, announcements, homeCategoryIds }
// - offers: the coupons the cart lists, [{ code, type, value, minOrder, label }]

const ADMIN_URL = '/api/admin';

// Shown until /api/options answers, and kept if it can't be reached: the starter list, every cover type
const DEFAULT_MODELS = phoneBrands.flatMap((brand) =>
  (phoneModels[brand] || []).map((name) => ({ id: `${brand}/${name}`, brand, name, coverTypes, available: true })));

// The store's own defaults, used the same way
export const DEFAULT_SETTINGS = {
  coverPrices: COVER_PRICES,
  shippingFee: SHIPPING_FEE,
  freeShippingOver: FREE_SHIPPING_THRESHOLD,
  announcements: ['BUY ANY 2 CASES AT ₹599', `FREE SHIPPING ON ORDERS OVER ₹${FREE_SHIPPING_THRESHOLD}`, '100% SECURE CHECKOUT'],
  homeCategoryIds: [],
};

export const fetchOptions = createAsyncThunk('options/fetch', async () => {
  const response = await fetch('/api/options');
  if (!response.ok) throw new Error('Could not load phone models and categories');
  const data = await response.json();
  if (!Array.isArray(data.phoneModels)) {
    throw new Error('The server is running an older version. Restart the backend to manage phone models and categories.');
  }
  return data;
});

const adminRequest = async (getState, path, method, body) => {
  const response = await fetch(`${ADMIN_URL}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getState().auth.token}` },
    body: body && JSON.stringify(body),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'Something went wrong. Please try again.');
  return data;
};

// Admin thunks reject with the server's message
const adminThunk = (type, request) => createAsyncThunk(type, async (arg, { getState, rejectWithValue }) => {
  try {
    return await request(arg, (path, method, body) => adminRequest(getState, path, method, body));
  } catch (err) {
    return rejectWithValue(err.message);
  }
});

// { brand, name, coverTypes }
export const addPhoneModel = adminThunk('options/addPhoneModel', (model, send) => send('/phone-models', 'POST', model));

// { id, coverTypes?, name?, available? }
export const updatePhoneModel = adminThunk('options/updatePhoneModel', ({ id, ...changes }, send) =>
  send(`/phone-models/${id}`, 'PUT', changes));

// { id, coverTypes }
export const setModelCoverTypes = (arg) => updatePhoneModel(arg);

// Every model id in its new order; answers with the full list
export const reorderPhoneModels = adminThunk('options/reorderPhoneModels', (ids, send) =>
  send('/phone-models/reorder', 'POST', { ids }));

// { brand, name }; answers with the full list
export const renamePhoneBrand = adminThunk('options/renamePhoneBrand', ({ brand, name }, send) =>
  send(`/phone-brands/${encodeURIComponent(brand)}`, 'PUT', { name }));

export const deletePhoneModel = adminThunk('options/deletePhoneModel', async (id, send) => {
  await send(`/phone-models/${id}`, 'DELETE');
  return id;
});

// Deletes every model of the brand
export const deletePhoneBrand = adminThunk('options/deletePhoneBrand', async (brand, send) => {
  await send(`/phone-brands/${encodeURIComponent(brand)}`, 'DELETE');
  return brand;
});

// A name, or { name, coverTypes }
export const addCategory = adminThunk('options/addCategory', (category, send) =>
  send('/categories', 'POST', typeof category === 'string' ? { name: category } : category));

export const deleteCategory = adminThunk('options/deleteCategory', async (id, send) => {
  await send(`/categories/${id}`, 'DELETE');
  return id;
});

// { id, name?, coverTypes? }
export const updateCategory = adminThunk('options/updateCategory', ({ id, ...changes }, send) =>
  send(`/categories/${id}`, 'PUT', changes));

// { id, name }
export const renameCategory = updateCategory;

export const reorderCategories = adminThunk('options/reorderCategories', (ids, send) =>
  send('/categories/reorder', 'POST', { ids }));

const optionsSlice = createSlice({
  name: 'options',
  initialState: {
    models: DEFAULT_MODELS,
    categories: [],
    settings: DEFAULT_SETTINGS,
    offers: [],
    // true once /api/options has answered, either way
    loaded: false,
    // true while the lists are the server's (not the defaults), so the admin can edit them
    fromServer: false,
    error: null,
  },
  reducers: {
    // The admin saved the Settings page: shoppers' copy of the settings follows
    storeSettingsSaved(state, action) {
      const { coverPrices, shippingFee, freeShippingOver, announcements, homeCategoryIds } = action.payload;
      state.settings = { coverPrices, shippingFee, freeShippingOver, announcements, homeCategoryIds };
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchOptions.fulfilled, (state, action) => {
        state.models = action.payload.phoneModels;
        state.categories = action.payload.categories || [];
        state.settings = { ...DEFAULT_SETTINGS, ...action.payload.settings };
        state.offers = action.payload.offers || [];
        state.loaded = true;
        state.fromServer = true;
        state.error = null;
      })
      .addCase(fetchOptions.rejected, (state, action) => {
        state.loaded = true;
        state.error = action.error.message;
      })
      .addCase(addPhoneModel.fulfilled, (state, action) => { state.models.push(action.payload); })
      .addCase(updatePhoneModel.fulfilled, (state, action) => {
        const i = state.models.findIndex((m) => m.id === action.payload.id);
        if (i !== -1) state.models[i] = action.payload;
      })
      .addCase(reorderPhoneModels.fulfilled, (state, action) => { state.models = action.payload; })
      .addCase(renamePhoneBrand.fulfilled, (state, action) => { state.models = action.payload; })
      .addCase(deletePhoneModel.fulfilled, (state, action) => {
        state.models = state.models.filter((m) => m.id !== action.payload);
      })
      .addCase(deletePhoneBrand.fulfilled, (state, action) => {
        state.models = state.models.filter((m) => m.brand !== action.payload);
      })
      .addCase(addCategory.fulfilled, (state, action) => { state.categories.push(action.payload); })
      .addCase(deleteCategory.fulfilled, (state, action) => {
        state.categories = state.categories.filter((c) => c.id !== action.payload);
      })
      .addCase(updateCategory.fulfilled, (state, action) => {
        const i = state.categories.findIndex((c) => c.id === action.payload.id);
        if (i !== -1) state.categories[i] = action.payload;
      })
      .addCase(reorderCategories.fulfilled, (state, action) => { state.categories = action.payload; });
  },
});

// Phones grouped by brand: { brands: ['Apple', ...], byBrand: { Apple: [model, ...] }, count }.
// Paused models (available: false) stay listed so they can be shown as unavailable; `count` skips them.
export const selectPhones = createSelector([(state) => state.options.models], (models) => {
  const byBrand = {};
  const brands = [];
  for (const model of models) {
    if (!byBrand[model.brand]) {
      byBrand[model.brand] = [];
      brands.push(model.brand);
    }
    byBrand[model.brand].push(model);
  }
  return { brands, byBrand, count: models.filter((m) => m.available !== false).length };
});

export const selectCategories = (state) => state.options.categories;

export const { storeSettingsSaved } = optionsSlice.actions;

export default optionsSlice.reducer;
