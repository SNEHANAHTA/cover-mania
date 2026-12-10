import { toProduct } from './catalog.js';
import { coverTypeWords, designCoverTypes, loadCategoryTypeLimits, loadProductCategoryIds } from './options.js';
import { loadSettings, parsePriceOverrides, productPrices, priceRangeLabel } from './settings.js';
import { queryDB } from './http.js';
import { getCatalog, findProduct } from './woocommerce.js';

// What things cost: the shop's products and their prices (from WooCommerce), cart lines at
// today's prices, and coupons.

// ---------- Shop products ----------

// The WooCommerce catalogue (woocommerce.js) plus each product's design categories (Anime, Floral, ...),
// which this app keeps in its own database by product slug for the Shop filters
const withCategories = (products, categoryIds) => products.map((p) => ({ ...p, categoryIds: categoryIds.get(p.id) || [] }));

export const shopProducts = async () => {
  const [{ products }, categoryIds] = await Promise.all([getCatalog(), loadProductCategoryIds(queryDB)]);
  return withCategories(products, categoryIds);
};

// One product by its slug, or null
export const shopProduct = async (id) => {
  const [product, categoryIds] = await Promise.all([findProduct(id), loadProductCategoryIds(queryDB, id)]);
  return product ? withCategories([product], categoryIds)[0] : null;
};

// The products with these slugs, in that order (ones no longer in the store are skipped)
export const shopProductsByIds = async (ids) => {
  const [{ bySlug }, categoryIds] = await Promise.all([getCatalog(), loadProductCategoryIds(queryDB)]);
  return withCategories(ids.map((id) => bySlug.get(id)).filter(Boolean), categoryIds);
};

// Why a design can't be ordered in this cover type, or null when it can.
// product.coverTypes lists the types WooCommerce sells it in right now ([] = out of stock).
export const designTypeProblem = (product, coverType) => {
  if (product.coverTypes.includes(coverType)) return null;
  return product.coverTypes.length ? `This design only comes as a ${coverTypeWords(product.coverTypes)}` : 'This design is out of stock right now';
};

// ---------- The admin's database copy ----------
// The admin panel still edits the old MySQL products table; the shop no longer reads it.

// products rows -> API shape: categories, the cover types the design can be made in (its categories
// can limit them, e.g. Transparent = Soft only), own price overrides, the price of each cover type and
// the price range label the cards show (worked out from the types it's actually made in)
export const decorateProducts = async (rows, { productId, settings } = {}) => {
  const [categoryIds, limits, storeSettings] = await Promise.all([
    loadProductCategoryIds(queryDB, productId),
    loadCategoryTypeLimits(queryDB),
    settings || loadSettings(queryDB),
  ]);
  return rows.map((row) => {
    const overrides = parsePriceOverrides(row.coverPrices);
    const prices = productPrices(overrides, storeSettings);
    const ids = categoryIds.get(row.id) || [];
    const types = designCoverTypes(ids, limits);
    const shown = types.length ? Object.fromEntries(types.map((t) => [t, prices[t]])) : prices;
    return {
      ...toProduct(row),
      categoryIds: ids,
      coverTypes: types,
      coverPrices: overrides,
      prices,
      priceRange: priceRangeLabel(shown),
    };
  });
};

export const fetchProduct = async (id) => {
  const [rows] = await queryDB('SELECT * FROM products WHERE id = ?', [id]);
  return rows.length ? (await decorateProducts(rows, { productId: id }))[0] : null;
};

const roundMoney = (n) => Math.round(n * 100) / 100;

// A user's cart at today's WooCommerce prices. A line its product can't be bought in any more (that
// cover type was removed or sold out) carries a `problem`, and checkout refuses it. Lines whose
// product is no longer in the store are left out.
export const loadPricedCart = async (userId) => {
  const [{ bySlug }, [rows]] = await Promise.all([
    getCatalog(),
    queryDB(
      'SELECT id AS cartItemId, product_id, quantity, brand, model, coverType FROM cart_items WHERE user_id = ? ORDER BY id',
      [userId]
    ),
  ]);
  return rows.flatMap(({ product_id: productId, ...row }) => {
    const product = bySlug.get(productId);
    if (!product) return [];
    const price = product.prices[row.coverType];
    const problem = price !== undefined ? null
      : product.coverTypes.length ? `Now only comes as a ${coverTypeWords(product.coverTypes)}. Please remove it and add it again.`
        : 'Out of stock right now. Please remove it.';
    const unitPrice = price ?? 0;
    return [{
      ...row,
      id: product.id,
      title: product.title,
      image: product.image,
      discount: product.discount,
      isTopDrop: product.isTopDrop,
      problem,
      quantity: Math.max(1, Number(row.quantity) || 1),
      unitPrice,
      priceRange: `₹${unitPrice.toFixed(2)}`,
    }];
  });
};

// ---------- Coupons ----------

export const toCoupon = (row) => ({
  id: row.id,
  code: row.code,
  type: row.type === 'flat' ? 'flat' : 'percent',
  value: Number(row.value),
  minOrder: Number(row.min_order),
  label: row.label || '',
  active: row.active === 1 || row.active === true,
  showInCart: row.show_in_cart === 1 || row.show_in_cart === true,
  expiresAt: row.expires_at ? toDateString(row.expires_at) : null,
  maxUses: row.max_uses ?? null,
  oncePerCustomer: row.once_per_customer === 1 || row.once_per_customer === true,
  uses: Number(row.uses ?? 0),
  createdAt: row.created_at,
});

// DATE column -> "2026-12-31" (mysql2 gives a local-time Date)
export const toDateString = (value) => {
  if (typeof value === 'string') return value.slice(0, 10);
  const d = new Date(value);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

// What shoppers see of a coupon
export const publicCoupon = (c) => ({ code: c.code, type: c.type, value: c.value, minOrder: c.minOrder, label: c.label });

// Paid orders that used each code (cancelled ones don't count)
const USES_SQL = `(SELECT COUNT(*) FROM orders o WHERE o.coupon_code = coupons.code
                   AND o.payment_status = 'paid' AND o.status <> 'Cancelled')`;

export const loadCoupons = async (where = '', params = []) => {
  const [rows] = await queryDB(`SELECT coupons.*, ${USES_SQL} AS uses FROM coupons ${where} ORDER BY coupons.created_at DESC, coupons.id DESC`, params);
  return rows.map(toCoupon);
};

const todayString = () => toDateString(new Date());

export const isCouponLive = (c) => c.active && (!c.expiresAt || c.expiresAt >= todayString())
  && (c.maxUses == null || c.uses < c.maxUses);

// Coupons offered in the cart (live and marked "show in cart")
export const loadCartOffers = async () =>
  (await loadCoupons('WHERE active = 1 AND show_in_cart = 1')).filter(isCouponLive).map(publicCoupon);

export const couponDiscount = (coupon, subtotal) => {
  if (!coupon || subtotal < coupon.minOrder) return 0;
  const raw = coupon.type === 'percent' ? (subtotal * coupon.value) / 100 : coupon.value;
  return roundMoney(Math.min(raw, subtotal));
};

// { coupon } when the code can be used on this subtotal, otherwise { error }
export const checkCoupon = async (rawCode, subtotal, userId) => {
  const code = String(rawCode || '').trim().toUpperCase();
  if (!code) return { error: 'Enter a coupon code.' };
  const [coupon] = await loadCoupons('WHERE code = ?', [code]);
  if (!coupon || !coupon.active) return { error: 'Invalid coupon code.' };
  if (coupon.expiresAt && coupon.expiresAt < todayString()) return { error: 'This coupon has expired.' };
  if (coupon.maxUses != null && coupon.uses >= coupon.maxUses) return { error: 'This coupon has been fully used.' };
  if (coupon.oncePerCustomer && userId) {
    const [[{ used }]] = await queryDB(
      "SELECT COUNT(*) AS used FROM orders WHERE user_id = ? AND coupon_code = ? AND payment_status = 'paid' AND status <> 'Cancelled'",
      [userId, code]
    );
    if (used > 0) return { error: "You've already used this coupon." };
  }
  if (subtotal < coupon.minOrder) {
    return { error: `This coupon needs a minimum order of ₹${coupon.minOrder}.`, coupon: publicCoupon(coupon), belowMinimum: true };
  }
  return { coupon: publicCoupon(coupon) };
};

// Everything checkout needs: lines, subtotal, coupon, shipping and total, all from the server's prices
export const buildQuote = async (userId, couponCode) => {
  const settings = await loadSettings(queryDB);
  const items = await loadPricedCart(userId);
  const subtotal = roundMoney(items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0));
  const count = items.reduce((sum, i) => sum + i.quantity, 0);

  let coupon = null;
  let couponError = '';
  if (couponCode) {
    const check = await checkCoupon(couponCode, subtotal, userId);
    if (check.error) couponError = check.error;
    else coupon = check.coupon;
  }
  const discount = couponDiscount(coupon, subtotal);
  // Free shipping goes by the order before any coupon, as the cart shows it
  const shippingFee = items.length && subtotal < settings.freeShippingOver ? settings.shippingFee : 0;
  const total = roundMoney(Math.max(0, subtotal - discount) + shippingFee);

  return { items, count, subtotal, coupon, couponError, discount, shippingFee, freeShippingOver: settings.freeShippingOver, total };
};
