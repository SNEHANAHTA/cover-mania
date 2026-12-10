import { COVER_PRICES, SHIPPING_FEE, FREE_SHIPPING_THRESHOLD, coverTypes } from '../src/utils/mockData.js';

// Store settings the admin edits on the Settings page, kept as JSON values in a `settings` table.
// Anything not saved yet falls back to these defaults (the values the shop was built with).
export const DEFAULT_SETTINGS = {
  coverPrices: COVER_PRICES,
  shippingFee: SHIPPING_FEE,
  freeShippingOver: FREE_SHIPPING_THRESHOLD,
  // Scrolling bar above the header
  announcements: ['BUY ANY 2 CASES AT ₹599', `FREE SHIPPING ON ORDERS OVER ₹${FREE_SHIPPING_THRESHOLD}`, '100% SECURE CHECKOUT'],
  // Category ids for the home page's collection pills; empty = the built-in pills
  homeCategoryIds: [],
  // Email the customer when their order's status changes (needs SMTP in backend/.env)
  notifyCustomers: true,
};

const parse = (value, fallback) => {
  try {
    return value == null ? fallback : JSON.parse(value);
  } catch {
    return fallback;
  }
};

export const loadSettings = async (query) => {
  const [rows] = await query('SELECT name, value FROM settings');
  const saved = Object.fromEntries(rows.map((r) => [r.name, parse(r.value, undefined)]));
  const settings = { ...DEFAULT_SETTINGS };
  for (const key of Object.keys(DEFAULT_SETTINGS)) {
    if (saved[key] !== undefined) settings[key] = saved[key];
  }
  // Prices saved before a cover type existed fall back to its default
  settings.coverPrices = { ...DEFAULT_SETTINGS.coverPrices, ...settings.coverPrices };
  return settings;
};

const money = (value) => {
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 && n <= 100000 ? Math.round(n * 100) / 100 : null;
};

// Request body -> clean settings (only the keys sent); returns { settings } or { error }
export const cleanSettings = (body) => {
  const out = {};
  if (body.coverPrices !== undefined) {
    out.coverPrices = {};
    for (const type of coverTypes) {
      const price = money(body.coverPrices?.[type]);
      if (price === null || price === 0) return { error: `Enter a price for ${type}` };
      out.coverPrices[type] = price;
    }
  }
  if (body.shippingFee !== undefined) {
    out.shippingFee = money(body.shippingFee);
    if (out.shippingFee === null) return { error: 'Shipping fee must be 0 or more' };
  }
  if (body.freeShippingOver !== undefined) {
    out.freeShippingOver = money(body.freeShippingOver);
    if (out.freeShippingOver === null) return { error: 'Free shipping amount must be 0 or more' };
  }
  if (body.announcements !== undefined) {
    if (!Array.isArray(body.announcements)) return { error: 'Announcements must be a list' };
    out.announcements = body.announcements.map((a) => String(a).trim()).filter(Boolean).slice(0, 10).map((a) => a.slice(0, 120));
  }
  if (body.homeCategoryIds !== undefined) {
    if (!Array.isArray(body.homeCategoryIds)) return { error: 'Home categories must be a list' };
    out.homeCategoryIds = [...new Set(body.homeCategoryIds.map(Number).filter(Number.isInteger))].slice(0, 12);
  }
  if (body.notifyCustomers !== undefined) out.notifyCustomers = Boolean(body.notifyCustomers);
  return { settings: out };
};

export const saveSettings = async (query, settings) => {
  for (const [name, value] of Object.entries(settings)) {
    await query(
      'INSERT INTO settings (name, value) VALUES (?, ?) ON DUPLICATE KEY UPDATE value = VALUES(value)',
      [name, JSON.stringify(value)]
    );
  }
};

// ---------- Prices ----------

// A product's own prices (products.coverPrices, JSON) override the store's per cover type
export const parsePriceOverrides = (value) => {
  const raw = parse(value, null);
  if (!raw || typeof raw !== 'object') return {};
  const out = {};
  for (const type of coverTypes) {
    const price = money(raw[type]);
    if (price) out[type] = price;
  }
  return out;
};

// Request body -> overrides to store (null when none are set)
export const cleanPriceOverrides = (value) => {
  if (value == null || typeof value !== 'object') return null;
  const out = {};
  for (const type of coverTypes) {
    if (value[type] === '' || value[type] == null) continue;
    const price = money(value[type]);
    if (price) out[type] = price;
  }
  return Object.keys(out).length ? out : null;
};

// What each cover type costs for this product
export const productPrices = (overrides, settings) =>
  Object.fromEntries(coverTypes.map((type) => [type, overrides[type] ?? settings.coverPrices[type]]));

const rupees = (n) => `₹${Number(n).toFixed(2)}`;

// { Glass: 399, Hard: 299, Soft: 299 } -> "₹299.00 - ₹399.00"
export const priceRangeLabel = (prices) => {
  const values = Object.values(prices);
  const min = Math.min(...values);
  const max = Math.max(...values);
  return min === max ? rupees(min) : `${rupees(min)} - ${rupees(max)}`;
};

export const formatRupeesLabel = rupees;
