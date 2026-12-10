import express from 'express';
import { queryDB, withTransaction, authenticateToken, requireAdmin, route, cleanText } from '../http.js';
import {
  slugify, cleanName, cleanCoverTypes, cleanIdList, toCategory, toPhoneModel, setProductCategories,
} from '../options.js';
import { coverTypes } from '../../src/utils/mockData.js';
import { loadSettings, cleanSettings, saveSettings, cleanPriceOverrides, productPrices, priceRangeLabel } from '../settings.js';
import { decorateProducts, fetchProduct, loadCoupons, toDateString } from '../pricing.js';
import { sendStatusUpdate } from '../mailer.js';
import { cloudinaryConfig, uploadImage } from '../cloudinary.js';
import { getCatalog } from '../woocommerce.js';
import { cleanDescription, cleanTags } from '../richText.js';
import { nextSku } from '../../src/utils/sku.js';
import getPool from '../db.js';

// Everything under /api/admin. Every route needs an admin's token.
const router = express.Router();
router.use('/admin', authenticateToken, requireAdmin);

export const ORDER_STATUSES = ['Processing', 'Shipped', 'Out for Delivery', 'Delivered', 'Cancelled'];

const mailConfigured = () => Boolean(process.env.SMTP_HOST);

// ---------- Dashboard ----------

router.get('/admin/stats', route(async (req, res) => {
  const [[counts]] = await queryDB(`
    SELECT
      (SELECT COUNT(*) FROM products) AS productCount,
      (SELECT COUNT(*) FROM users) AS userCount,
      (SELECT COUNT(*) FROM orders) AS orderCount,
      (SELECT COALESCE(SUM(total), 0) FROM orders WHERE payment_status = 'paid' AND status <> 'Cancelled') AS revenue,
      (SELECT COUNT(*) FROM messages WHERE is_read = 0) AS unreadMessages,
      (SELECT COUNT(*) FROM reviews WHERE status = 'pending') AS pendingReviews
  `);
  const [statusRows] = await queryDB('SELECT status, COUNT(*) AS count FROM orders GROUP BY status');
  res.json({
    ...counts,
    revenue: Number(counts.revenue),
    byStatus: Object.fromEntries(statusRows.map((r) => [r.status, r.count])),
  });
}));

// ---------- Products ----------

const cleanImageUrl = (value) => {
  const src = cleanText(value, 500);
  return /^(\/|https?:\/\/)/i.test(src) ? src : '';
};

const cleanImages = (list) => (Array.isArray(list) ? list : [])
  .map((img) => (typeof img === 'string' ? { src: img } : img || {}))
  .map((img) => ({
    src: cleanImageUrl(img.src),
    ...(cleanImageUrl(img.thumb) ? { thumb: cleanImageUrl(img.thumb) } : {}),
    ...(cleanText(img.alt, 200) ? { alt: cleanText(img.alt, 200) } : {}),
  }))
  .filter((img) => img.src)
  .slice(0, 12);

const cleanSpecs = (list) => (Array.isArray(list) ? list : [])
  .map((s) => ({ label: cleanText(s?.label, 60), value: cleanText(s?.value, 300) }))
  .filter((s) => s.label && s.value)
  .slice(0, 20);

// Every product needs its own SKU (see src/utils/sku.js); `productId` is the one being edited
const checkSku = async (sku, productId) => {
  if (!sku) return 'SKU is required';
  const [taken] = await queryDB(
    'SELECT title FROM products WHERE LOWER(TRIM(sku)) = LOWER(?) AND id <> ? LIMIT 1',
    [sku, productId ?? '']
  );
  if (!taken.length) return null;
  const [rows] = await queryDB('SELECT sku FROM products WHERE sku IS NOT NULL');
  return `SKU ${sku} is already used by "${taken[0].title}". The next free one is ${nextSku(rows.map((r) => r.sku))}.`;
};

// Request body -> product columns, or { error }
const readProductBody = async (body, productId = null) => {
  const title = cleanText(body.title, 255);
  if (!title) return { error: 'Title is required' };
  const sku = cleanText(body.sku, 100);
  const skuError = await checkSku(sku, productId);
  if (skuError) return { error: skuError };
  let images = cleanImages(body.images);
  // The old form sent one image URL
  if (!images.length && cleanImageUrl(body.image)) images = [{ src: cleanImageUrl(body.image) }];
  if (!images.length) return { error: 'Add at least one photo' };

  // The long description and tags only change when the form sends them, so a page still running
  // an older form can't wipe them
  const extra = {};
  if ('descriptionHtml' in body) {
    const description = cleanDescription(body.descriptionHtml);
    if (description.error) return { error: description.error };
    extra.descriptionHtml = description.html || null;
  }
  if ('tags' in body) extra.tags = JSON.stringify(cleanTags(body.tags));

  const overrides = cleanPriceOverrides(body.coverPrices);
  const settings = await loadSettings(queryDB);
  return {
    columns: {
      title,
      image: images[0].src,
      images: JSON.stringify(images),
      sku,
      shortDescription: cleanText(body.shortDescription, 2000) || null,
      ...extra,
      specs: JSON.stringify(cleanSpecs(body.specs)),
      discount: cleanText(body.discount, 50) || null,
      isTopDrop: body.isTopDrop ? 1 : 0,
      coverPrices: overrides ? JSON.stringify(overrides) : null,
      // Kept in step for anything that still reads the stored label
      priceRange: priceRangeLabel(productPrices(overrides || {}, settings)),
    },
    categoryIds: cleanIdList(body.categoryIds),
  };
};

router.post('/admin/products', route(async (req, res) => {
  const { error, columns, categoryIds } = await readProductBody(req.body);
  if (error) return res.status(400).json({ error });
  const id = `${slugify(columns.title) || 'design'}-${Date.now().toString(36)}`;
  const names = Object.keys(columns);
  await queryDB(
    `INSERT INTO products (id, ${names.join(', ')}) VALUES (?, ${names.map(() => '?').join(', ')})`,
    [id, ...Object.values(columns)]
  );
  if (categoryIds?.length) await setProductCategories(getPool(), id, categoryIds);
  res.json(await fetchProduct(id));
}));

// `categoryIds` (optional) replaces the product's categories
router.put('/admin/products/:id', route(async (req, res) => {
  const { error, columns, categoryIds } = await readProductBody(req.body, req.params.id);
  if (error) return res.status(400).json({ error });
  const names = Object.keys(columns);
  const [result] = await queryDB(
    `UPDATE products SET ${names.map((n) => `${n} = ?`).join(', ')} WHERE id = ?`,
    [...Object.values(columns), req.params.id]
  );
  if (result.affectedRows === 0) return res.status(404).json({ error: 'Product not found' });
  if (categoryIds) await setProductCategories(getPool(), req.params.id, categoryIds);
  res.json(await fetchProduct(req.params.id));
}));

router.delete('/admin/products/:id', route(async (req, res) => {
  const [result] = await queryDB('DELETE FROM products WHERE id = ?', [req.params.id]);
  if (result.affectedRows === 0) return res.status(404).json({ error: 'Product not found' });
  res.json({ success: true });
}));

const BULK_ACTIONS = ['addCategory', 'removeCategory', 'setDiscount', 'setTopDrop', 'delete'];

// One change to many products: { ids, action, categoryId?, discount?, value? }
router.post('/admin/products/bulk', route(async (req, res) => {
  const ids = Array.isArray(req.body.ids) ? [...new Set(req.body.ids.map(String))].slice(0, 1000) : [];
  const { action } = req.body;
  if (!ids.length) return res.status(400).json({ error: 'Select at least one product' });
  if (!BULK_ACTIONS.includes(action)) return res.status(400).json({ error: 'Unknown bulk action' });

  if (action === 'delete') {
    const [result] = await queryDB('DELETE FROM products WHERE id IN (?)', [ids]);
    return res.json({ deleted: ids, count: result.affectedRows });
  }

  if (action === 'addCategory' || action === 'removeCategory') {
    const categoryId = Number(req.body.categoryId);
    const [[category]] = await queryDB('SELECT id FROM categories WHERE id = ?', [categoryId]);
    if (!category) return res.status(400).json({ error: 'Pick a category' });
    if (action === 'addCategory') {
      await queryDB('INSERT IGNORE INTO product_categories (product_id, category_id) SELECT id, ? FROM products WHERE id IN (?)', [categoryId, ids]);
    } else {
      await queryDB('DELETE FROM product_categories WHERE category_id = ? AND product_id IN (?)', [categoryId, ids]);
    }
  } else if (action === 'setDiscount') {
    await queryDB('UPDATE products SET discount = ? WHERE id IN (?)', [cleanText(req.body.discount, 50) || null, ids]);
  } else if (action === 'setTopDrop') {
    await queryDB('UPDATE products SET isTopDrop = ? WHERE id IN (?)', [req.body.value ? 1 : 0, ids]);
  }

  const [rows] = await queryDB('SELECT * FROM products WHERE id IN (?)', [ids]);
  res.json({ products: await decorateProducts(rows) });
}));

// Product photo upload: the request body is the image file itself (Content-Type image/...)
const IMAGE_SIGNATURES = [
  { ext: 'jpg', test: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  { ext: 'png', test: (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) },
  { ext: 'gif', test: (b) => b.subarray(0, 4).toString('latin1') === 'GIF8' },
  { ext: 'webp', test: (b) => b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP' },
  { ext: 'avif', test: (b) => b.subarray(4, 12).toString('latin1') === 'ftypavif' },
];

router.post('/admin/uploads', express.raw({ type: 'image/*', limit: '8mb' }), route(async (req, res) => {
  const body = Buffer.isBuffer(req.body) ? req.body : null;
  if (!body?.length) return res.status(400).json({ error: 'Send a JPG, PNG, WebP, GIF or AVIF image' });
  const kind = IMAGE_SIGNATURES.find((s) => s.test(body));
  if (!kind) return res.status(400).json({ error: 'That file is not a JPG, PNG, WebP, GIF or AVIF image' });

  // Photos go to Cloudinary, never to this server's disk
  if (!cloudinaryConfig()) {
    return res.status(503).json({ error: 'Photo uploads need Cloudinary: add CLOUDINARY_URL to backend/.env and restart the server' });
  }
  try {
    const { url } = await uploadImage(body, `image/${kind.ext === 'jpg' ? 'jpeg' : kind.ext}`);
    res.json({ src: url });
  } catch (err) {
    console.error('Cloudinary upload failed:', err.message);
    res.status(502).json({ error: `Upload to Cloudinary failed: ${err.message}` });
  }
}));

// ---------- Phone models ----------

const MODEL_COVER_TYPES_REQUIRED = 'Pick at least one cover type this model can be made in';

const fetchModel = async (id) => {
  const [rows] = await queryDB('SELECT * FROM phone_models WHERE id = ?', [id]);
  return rows.length ? toPhoneModel(rows[0]) : null;
};

// A brand exists while it has at least one model; adding a model under a new brand name creates it.
router.post('/admin/phone-models', route(async (req, res) => {
  const name = cleanName(req.body.name);
  let brand = cleanName(req.body.brand);
  const types = cleanCoverTypes(req.body.coverTypes);
  if (!brand || !name) return res.status(400).json({ error: 'Brand and model name are required' });
  if (brand.length > 100 || name.length > 100) return res.status(400).json({ error: 'Brand and model name must be at most 100 characters' });
  if (types.length === 0) return res.status(400).json({ error: MODEL_COVER_TYPES_REQUIRED });

  // Reuse the existing spelling of the brand ("apple" -> "Apple")
  const [[existing]] = await queryDB('SELECT brand FROM phone_models WHERE brand = ? LIMIT 1', [brand]);
  if (existing) brand = existing.brand;
  try {
    const [result] = await queryDB(
      'INSERT INTO phone_models (brand, name, coverTypes, sortOrder) SELECT ?, ?, ?, COALESCE(MAX(sortOrder), -1) + 1 FROM phone_models',
      [brand, name, JSON.stringify(types)]
    );
    res.json(await fetchModel(result.insertId));
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: `${brand} ${name} is already in the list` });
    throw err;
  }
}));

// Any of: coverTypes, name (rename), available (pause / resume)
router.put('/admin/phone-models/:id', route(async (req, res) => {
  const model = await fetchModel(req.params.id);
  if (!model) return res.status(404).json({ error: 'Phone model not found' });

  const updates = {};
  if (req.body.coverTypes !== undefined) {
    const types = cleanCoverTypes(req.body.coverTypes);
    if (types.length === 0) return res.status(400).json({ error: MODEL_COVER_TYPES_REQUIRED });
    updates.coverTypes = JSON.stringify(types);
  }
  if (req.body.name !== undefined) {
    const name = cleanName(req.body.name);
    if (!name || name.length > 100) return res.status(400).json({ error: 'Model name must be 1 to 100 characters' });
    updates.name = name;
  }
  if (req.body.available !== undefined) updates.available = req.body.available ? 1 : 0;
  if (!Object.keys(updates).length) return res.json(model);

  try {
    await queryDB(`UPDATE phone_models SET ${Object.keys(updates).map((k) => `${k} = ?`).join(', ')} WHERE id = ?`,
      [...Object.values(updates), req.params.id]);
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: `${model.brand} ${updates.name} is already in the list` });
    throw err;
  }
  res.json(await fetchModel(req.params.id));
}));

router.delete('/admin/phone-models/:id', route(async (req, res) => {
  const [result] = await queryDB('DELETE FROM phone_models WHERE id = ?', [req.params.id]);
  if (result.affectedRows === 0) return res.status(404).json({ error: 'Phone model not found' });
  res.json({ success: true });
}));

// The whole list in its new order: { ids: [modelId, ...] }. Brands are listed in the order of their first model.
router.post('/admin/phone-models/reorder', route(async (req, res) => {
  const ids = cleanIdList(req.body.ids) || [];
  await withTransaction(async (conn) => {
    for (const [index, id] of ids.entries()) {
      await conn.query('UPDATE phone_models SET sortOrder = ? WHERE id = ?', [index, id]);
    }
  });
  const [rows] = await queryDB('SELECT * FROM phone_models ORDER BY sortOrder, id');
  res.json(rows.map(toPhoneModel));
}));

router.put('/admin/phone-brands/:brand', route(async (req, res) => {
  const name = cleanName(req.body.name);
  if (!name || name.length > 100) return res.status(400).json({ error: 'Brand name must be 1 to 100 characters' });
  try {
    const [result] = await queryDB('UPDATE phone_models SET brand = ? WHERE brand = ?', [name, req.params.brand]);
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Brand not found' });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: `${name} already has a model with the same name as one of ${req.params.brand}'s` });
    throw err;
  }
  const [rows] = await queryDB('SELECT * FROM phone_models ORDER BY sortOrder, id');
  res.json(rows.map(toPhoneModel));
}));

// Removes a brand: every model listed under it
router.delete('/admin/phone-brands/:brand', route(async (req, res) => {
  const [result] = await queryDB('DELETE FROM phone_models WHERE brand = ?', [req.params.brand]);
  if (result.affectedRows === 0) return res.status(404).json({ error: 'Brand not found' });
  res.json({ success: true, removed: result.affectedRows });
}));

// ---------- Categories ----------

const readCategoryName = (body) => {
  const name = cleanName(body.name);
  if (!name) return { error: 'Category name is required' };
  if (name.length > 100) return { error: 'Category name must be at most 100 characters' };
  const slug = slugify(name);
  if (!slug) return { error: 'Use some letters or numbers in the name' };
  return { name, slug };
};

// `coverTypes` from a request: the types the category's designs can be made in. Returns
// { value } to store (null = any type) or { error }; { skip } when the body doesn't mention it.
const readCategoryTypes = (body) => {
  if (body.coverTypes === undefined) return { skip: true };
  if (body.coverTypes === null) return { value: null };
  const types = cleanCoverTypes(body.coverTypes);
  if (!types.length) return { error: 'Pick at least one cover type' };
  return { value: types.length === coverTypes.length ? null : JSON.stringify(types) };
};

const loadCategory = async (id) => {
  const [[row]] = await queryDB('SELECT id, name, slug, coverTypes FROM categories WHERE id = ?', [id]);
  return row ? toCategory(row) : null;
};

// The slug is what Shop links use: /shop?style=spider-man
router.post('/admin/categories', route(async (req, res) => {
  const { error, name, slug } = readCategoryName(req.body);
  if (error) return res.status(400).json({ error });
  const types = readCategoryTypes(req.body);
  if (types.error) return res.status(400).json({ error: types.error });
  try {
    const [result] = await queryDB(
      'INSERT INTO categories (name, slug, coverTypes, sortOrder) SELECT ?, ?, ?, COALESCE(MAX(sortOrder), -1) + 1 FROM categories',
      [name, slug, types.value ?? null]
    );
    res.json(await loadCategory(result.insertId));
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: `There's already a category like "${name}"` });
    throw err;
  }
}));

// { name?, coverTypes? }. Renaming also changes the Shop link (its slug).
router.put('/admin/categories/:id', route(async (req, res) => {
  const sets = [];
  const params = [];
  let name;
  if (req.body.name !== undefined) {
    const named = readCategoryName(req.body);
    if (named.error) return res.status(400).json({ error: named.error });
    ({ name } = named);
    sets.push('name = ?', 'slug = ?');
    params.push(named.name, named.slug);
  }
  const types = readCategoryTypes(req.body);
  if (types.error) return res.status(400).json({ error: types.error });
  if (!types.skip) {
    sets.push('coverTypes = ?');
    params.push(types.value);
  }
  if (!sets.length) return res.status(400).json({ error: 'Nothing to change' });
  try {
    const [result] = await queryDB(`UPDATE categories SET ${sets.join(', ')} WHERE id = ?`, [...params, req.params.id]);
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Category not found' });
    res.json(await loadCategory(req.params.id));
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: `There's already a category like "${name}"` });
    throw err;
  }
}));

router.post('/admin/categories/reorder', route(async (req, res) => {
  const ids = cleanIdList(req.body.ids) || [];
  await withTransaction(async (conn) => {
    for (const [index, id] of ids.entries()) {
      await conn.query('UPDATE categories SET sortOrder = ? WHERE id = ?', [index, id]);
    }
  });
  const [rows] = await queryDB('SELECT id, name, slug, coverTypes FROM categories ORDER BY sortOrder, id');
  res.json(rows.map(toCategory));
}));

// Deleting a category takes it off its products; the products stay
router.delete('/admin/categories/:id', route(async (req, res) => {
  const [result] = await queryDB('DELETE FROM categories WHERE id = ?', [req.params.id]);
  if (result.affectedRows === 0) return res.status(404).json({ error: 'Category not found' });
  res.json({ success: true });
}));

// ---------- Settings ----------

const settingsResponse = async () => ({
  ...(await loadSettings(queryDB)),
  mailConfigured: mailConfigured(),
  adminAlertEmail: Boolean(process.env.ADMIN_ALERT_EMAIL),
});

router.get('/admin/settings', route(async (req, res) => {
  res.json(await settingsResponse());
}));

router.put('/admin/settings', route(async (req, res) => {
  const { error, settings } = cleanSettings(req.body);
  if (error) return res.status(400).json({ error });
  await saveSettings(queryDB, settings);
  res.json(await settingsResponse());
}));

// ---------- Coupons ----------

const readCoupon = (body) => {
  const code = cleanText(body.code, 40).toUpperCase().replace(/\s+/g, '');
  if (!/^[A-Z0-9_-]{3,40}$/.test(code)) return { error: 'Codes are 3 to 40 letters, numbers, - or _' };
  const type = body.type === 'flat' ? 'flat' : 'percent';
  const value = Number(body.value);
  if (!(value > 0)) return { error: 'Enter how much the coupon takes off' };
  if (type === 'percent' && value > 100) return { error: 'A percentage can be at most 100' };
  const minOrder = Number(body.minOrder) || 0;
  if (minOrder < 0) return { error: 'Minimum order must be 0 or more' };
  const expiresAt = body.expiresAt ? String(body.expiresAt).slice(0, 10) : null;
  if (expiresAt && !/^\d{4}-\d{2}-\d{2}$/.test(expiresAt)) return { error: 'Pick a valid expiry date' };
  const maxUses = body.maxUses === '' || body.maxUses == null ? null : parseInt(body.maxUses, 10);
  if (maxUses !== null && !(maxUses >= 1)) return { error: 'Usage limit must be 1 or more (or empty for no limit)' };

  const off = type === 'percent' ? `${value}% off` : `₹${value} off`;
  const label = cleanText(body.label, 150) || (minOrder > 0 ? `${off} on orders above ₹${minOrder}` : `${off} your order`);
  return {
    row: {
      code, type, value, min_order: minOrder, label,
      active: body.active === false ? 0 : 1,
      show_in_cart: body.showInCart === false ? 0 : 1,
      expires_at: expiresAt,
      max_uses: maxUses,
      once_per_customer: body.oncePerCustomer ? 1 : 0,
    },
  };
};

router.get('/admin/coupons', route(async (req, res) => {
  res.json(await loadCoupons());
}));

router.post('/admin/coupons', route(async (req, res) => {
  const { error, row } = readCoupon(req.body);
  if (error) return res.status(400).json({ error });
  try {
    const [result] = await queryDB('INSERT INTO coupons SET ?', [row]);
    res.json((await loadCoupons('WHERE id = ?', [result.insertId]))[0]);
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: `There's already a coupon ${row.code}` });
    throw err;
  }
}));

router.put('/admin/coupons/:id', route(async (req, res) => {
  const { error, row } = readCoupon(req.body);
  if (error) return res.status(400).json({ error });
  try {
    const [result] = await queryDB('UPDATE coupons SET ? WHERE id = ?', [row, req.params.id]);
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Coupon not found' });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: `There's already a coupon ${row.code}` });
    throw err;
  }
  res.json((await loadCoupons('WHERE id = ?', [req.params.id]))[0]);
}));

router.delete('/admin/coupons/:id', route(async (req, res) => {
  const [result] = await queryDB('DELETE FROM coupons WHERE id = ?', [req.params.id]);
  if (result.affectedRows === 0) return res.status(404).json({ error: 'Coupon not found' });
  res.json({ success: true });
}));

// ---------- Orders ----------

const ORDER_SQL = `SELECT o.*, u.name AS customer_name, u.email AS customer_email
                   FROM orders o JOIN users u ON o.user_id = u.id`;

const attachItems = async (orders) => {
  if (!orders.length) return [];
  const [items] = await queryDB('SELECT * FROM order_items WHERE order_id IN (?) ORDER BY id', [orders.map((o) => o.id)]);
  return orders.map((order) => ({ ...order, items: items.filter((i) => i.order_id === order.id) }));
};

const fetchOrder = async (id) => {
  const [rows] = await queryDB(`${ORDER_SQL} WHERE o.id = ?`, [id]);
  return rows.length ? (await attachItems(rows))[0] : null;
};

router.get('/admin/orders', route(async (req, res) => {
  const [orders] = await queryDB(`${ORDER_SQL} ORDER BY o.created_at DESC, o.id DESC`);
  res.json(await attachItems(orders));
}));

router.get('/admin/orders/:id', route(async (req, res) => {
  const order = await fetchOrder(req.params.id);
  if (!order) return res.status(404).json({ error: 'Order not found' });
  const [[{ orderCount }]] = await queryDB('SELECT COUNT(*) AS orderCount FROM orders WHERE user_id = ?', [order.user_id]);
  res.json({ ...order, customer_order_count: orderCount });
}));

// Status, courier / tracking and the private note. The customer is emailed when the status changes
// (if "Email customers" is on in Settings and email is set up).
const updateOrder = async (id, changes) => {
  const before = await fetchOrder(id);
  if (!before) return null;
  const keys = Object.keys(changes);
  if (keys.length) {
    await queryDB(`UPDATE orders SET ${keys.map((k) => `${k} = ?`).join(', ')} WHERE id = ?`, [...Object.values(changes), id]);
  }
  const order = await fetchOrder(id);
  if (changes.status && changes.status !== before.status) {
    const settings = await loadSettings(queryDB);
    if (settings.notifyCustomers !== false) sendStatusUpdate(order, order.customer_email, order.customer_name);
  }
  return order;
};

router.put('/admin/orders/:id/status', route(async (req, res) => {
  const { status } = req.body;
  if (!ORDER_STATUSES.includes(status)) return res.status(400).json({ error: `Status must be one of: ${ORDER_STATUSES.join(', ')}` });
  const order = await updateOrder(req.params.id, { status });
  if (!order) return res.status(404).json({ error: 'Order not found' });
  res.json(order);
}));

router.put('/admin/orders/:id', route(async (req, res) => {
  const changes = {};
  if (req.body.status !== undefined) {
    if (!ORDER_STATUSES.includes(req.body.status)) return res.status(400).json({ error: `Status must be one of: ${ORDER_STATUSES.join(', ')}` });
    changes.status = req.body.status;
  }
  for (const [key, max] of [['courier', 100], ['tracking_number', 100], ['admin_note', 5000]]) {
    if (req.body[key] !== undefined) changes[key] = cleanText(req.body[key], max) || null;
  }
  if (req.body.tracking_url !== undefined) {
    const url = cleanText(req.body.tracking_url, 500);
    if (url && !/^https?:\/\//i.test(url)) return res.status(400).json({ error: 'The tracking link must start with http:// or https://' });
    changes.tracking_url = url || null;
  }
  const order = await updateOrder(req.params.id, changes);
  if (!order) return res.status(404).json({ error: 'Order not found' });
  res.json(order);
}));

// ---------- Customers ----------

router.get('/admin/customers', route(async (req, res) => {
  const [rows] = await queryDB(`
    SELECT u.id, u.name, u.email, u.is_admin, u.google_id IS NOT NULL AS google,
           COUNT(o.id) AS orderCount,
           COALESCE(SUM(CASE WHEN o.payment_status = 'paid' AND o.status <> 'Cancelled' THEN o.total ELSE 0 END), 0) AS totalSpent,
           MAX(o.created_at) AS lastOrderAt
    FROM users u LEFT JOIN orders o ON o.user_id = u.id
    GROUP BY u.id
    ORDER BY u.id DESC
  `);
  res.json(rows.map((r) => ({ ...r, is_admin: r.is_admin === 1, google: r.google === 1, totalSpent: Number(r.totalSpent) })));
}));

router.get('/admin/customers/:id', route(async (req, res) => {
  const [users] = await queryDB('SELECT id, name, email, is_admin, google_id IS NOT NULL AS google FROM users WHERE id = ?', [req.params.id]);
  if (!users.length) return res.status(404).json({ error: 'Customer not found' });
  const [orders] = await queryDB('SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC', [req.params.id]);
  const [addresses] = await queryDB('SELECT * FROM addresses WHERE user_id = ? ORDER BY is_default DESC, created_at DESC', [req.params.id]);
  const user = users[0];
  res.json({ ...user, is_admin: user.is_admin === 1, google: user.google === 1, orders: await attachItems(orders), addresses });
}));

// Gives or takes admin access. It takes effect the next time that person logs in.
router.put('/admin/customers/:id/admin', route(async (req, res) => {
  if (Number(req.params.id) === req.user.id) return res.status(400).json({ error: "You can't change your own admin access" });
  const [result] = await queryDB('UPDATE users SET is_admin = ? WHERE id = ?', [req.body.is_admin ? 1 : 0, req.params.id]);
  if (result.affectedRows === 0) return res.status(404).json({ error: 'Customer not found' });
  res.json({ id: Number(req.params.id), is_admin: Boolean(req.body.is_admin) });
}));

// ---------- Contact messages ----------

router.get('/admin/messages', route(async (req, res) => {
  const [rows] = await queryDB('SELECT * FROM messages ORDER BY created_at DESC, id DESC');
  res.json(rows.map((r) => ({ ...r, is_read: r.is_read === 1 })));
}));

router.put('/admin/messages/:id', route(async (req, res) => {
  const [result] = await queryDB('UPDATE messages SET is_read = ? WHERE id = ?', [req.body.is_read ? 1 : 0, req.params.id]);
  if (result.affectedRows === 0) return res.status(404).json({ error: 'Message not found' });
  res.json({ id: Number(req.params.id), is_read: Boolean(req.body.is_read) });
}));

router.delete('/admin/messages/:id', route(async (req, res) => {
  const [result] = await queryDB('DELETE FROM messages WHERE id = ?', [req.params.id]);
  if (result.affectedRows === 0) return res.status(404).json({ error: 'Message not found' });
  res.json({ success: true });
}));

// ---------- Reviews ----------

const REVIEW_STATUSES = ['pending', 'approved', 'hidden'];

// Each with its product's title and photo from the WooCommerce catalogue (the slug when it's gone)
router.get('/admin/reviews', route(async (req, res) => {
  const [[rows], { bySlug }] = await Promise.all([
    queryDB('SELECT * FROM reviews ORDER BY created_at DESC, id DESC'),
    getCatalog(),
  ]);
  res.json(rows.map((r) => ({
    ...r,
    product_title: bySlug.get(r.product_id)?.title ?? r.product_id,
    product_image: bySlug.get(r.product_id)?.image ?? null,
  })));
}));

router.put('/admin/reviews/:id', route(async (req, res) => {
  if (!REVIEW_STATUSES.includes(req.body.status)) return res.status(400).json({ error: 'Status must be pending, approved or hidden' });
  const [result] = await queryDB('UPDATE reviews SET status = ? WHERE id = ?', [req.body.status, req.params.id]);
  if (result.affectedRows === 0) return res.status(404).json({ error: 'Review not found' });
  res.json({ id: Number(req.params.id), status: req.body.status });
}));

router.delete('/admin/reviews/:id', route(async (req, res) => {
  const [result] = await queryDB('DELETE FROM reviews WHERE id = ?', [req.params.id]);
  if (result.affectedRows === 0) return res.status(404).json({ error: 'Review not found' });
  res.json({ success: true });
}));

// ---------- Reports ----------

const unitPrice = (priceRange) => parseFloat(String(priceRange || '0').replace(/[^\d.]/g, '')) || 0;

// Start of the day / week (Monday) / month that a date falls in, as "YYYY-MM-DD"
const periodStart = (date, group) => {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  if (group === 'week') d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  if (group === 'month') d.setDate(1);
  return toDateString(d);
};

const nextPeriod = (dateString, group) => {
  const d = new Date(`${dateString}T00:00:00`);
  if (group === 'day') d.setDate(d.getDate() + 1);
  else if (group === 'week') d.setDate(d.getDate() + 7);
  else d.setMonth(d.getMonth() + 1);
  return toDateString(d);
};

const tally = (map, key, fields) => {
  const entry = map.get(key) || { ...fields.base, units: 0, revenue: 0 };
  entry.units += fields.units;
  entry.revenue += fields.revenue;
  map.set(key, entry);
};

const ranked = (map, limit) => [...map.values()]
  .map((e) => ({ ...e, revenue: Math.round(e.revenue * 100) / 100 }))
  .sort((a, b) => b.units - a.units || b.revenue - a.revenue)
  .slice(0, limit);

// Paid, not cancelled orders in the last `days` days (0 = all time), grouped by day / week / month
router.get('/admin/reports', route(async (req, res) => {
  const days = Math.max(0, Math.min(3650, parseInt(req.query.days, 10) || 0));
  const group = ['day', 'week', 'month'].includes(req.query.group) ? req.query.group : 'day';

  const [orders] = await queryDB(
    `SELECT id, user_id, total, discount, created_at FROM orders
     WHERE payment_status = 'paid' AND status <> 'Cancelled'
     ${days ? 'AND created_at >= CURDATE() - INTERVAL ? DAY' : ''}
     ORDER BY created_at`,
    days ? [days - 1] : []
  );
  const orderIds = orders.map((o) => o.id);
  const [items] = orderIds.length
    ? await queryDB('SELECT * FROM order_items WHERE order_id IN (?)', [orderIds])
    : [[]];
  const [links] = await queryDB('SELECT pc.product_id, c.name FROM product_categories pc JOIN categories c ON c.id = pc.category_id');
  const categoriesOf = new Map();
  for (const l of links) {
    if (!categoriesOf.has(l.product_id)) categoriesOf.set(l.product_id, []);
    categoriesOf.get(l.product_id).push(l.name);
  }

  // Revenue per period, with empty periods filled in so the chart's time axis is even
  const byPeriod = new Map();
  for (const o of orders) {
    const key = periodStart(o.created_at, group);
    const entry = byPeriod.get(key) || { period: key, revenue: 0, orders: 0 };
    entry.revenue += Number(o.total);
    entry.orders += 1;
    byPeriod.set(key, entry);
  }
  const series = [];
  if (orders.length || days) {
    const first = days ? periodStart(new Date(Date.now() - (days - 1) * 86400000), group) : periodStart(orders[0].created_at, group);
    const last = periodStart(new Date(), group);
    for (let p = first; p <= last && series.length < 1000; p = nextPeriod(p, group)) {
      const entry = byPeriod.get(p) || { period: p, revenue: 0, orders: 0 };
      series.push({ ...entry, revenue: Math.round(entry.revenue * 100) / 100 });
    }
  }

  const products = new Map();
  const models = new Map();
  const types = new Map();
  const categories = new Map();
  let units = 0;
  for (const item of items) {
    const qty = Number(item.quantity) || 1;
    const revenue = unitPrice(item.priceRange) * qty;
    units += qty;
    tally(products, item.product_id || item.title, { base: { id: item.product_id, title: item.title, image: item.image }, units: qty, revenue });
    if (item.model) tally(models, `${item.brand}|${item.model}`, { base: { brand: item.brand, model: item.model }, units: qty, revenue });
    if (item.coverType) tally(types, item.coverType, { base: { coverType: item.coverType }, units: qty, revenue });
    const names = categoriesOf.get(item.product_id);
    for (const name of names?.length ? names : ['No category']) tally(categories, name, { base: { name }, units: qty, revenue });
  }

  const revenue = orders.reduce((s, o) => s + Number(o.total), 0);
  res.json({
    group,
    days,
    totals: {
      revenue: Math.round(revenue * 100) / 100,
      orders: orders.length,
      units,
      averageOrder: orders.length ? Math.round((revenue / orders.length) * 100) / 100 : 0,
      discounts: Math.round(orders.reduce((s, o) => s + Number(o.discount || 0), 0) * 100) / 100,
      customers: new Set(orders.map((o) => o.user_id)).size,
    },
    series,
    topProducts: ranked(products, 10),
    topModels: ranked(models, 10),
    coverTypes: ranked(types, 10),
    categories: ranked(categories, 20),
  });
}));

export default router;
