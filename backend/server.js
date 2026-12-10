import express from 'express';
import compression from 'compression';
import bcrypt from 'bcryptjs';
import cors from 'cors';
import jwt from 'jsonwebtoken';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { OAuth2Client } from 'google-auth-library';
import { queryDB, authenticateToken, JWT_SECRET } from './http.js';
import { toCategory, toPhoneModel } from './options.js';
import { loadSettings } from './settings.js';
import { shopProducts, shopProduct, shopProductsByIds, loadCartOffers } from './pricing.js';
import { findProduct, warmCatalog } from './woocommerce.js';
import adminRouter from './routes/admin.js';
import shopRouter from './routes/shop.js';
import { coverTypes } from '../src/utils/mockData.js';

const app = express();
// gzip for JSON, HTML, JS and CSS (images are already compressed and are skipped)
app.use(compression());
app.use(cors());
app.use(express.json());

const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || '';
const googleClient = GOOGLE_CLIENT_ID ? new OAuth2Client(GOOGLE_CLIENT_ID) : null;

// --- ROUTES ---
// Admin tools (routes/admin.js) and the cart, checkout, reviews and contact form (routes/shop.js)
app.use('/api', adminRouter);
app.use('/api', shopRouter);

// PRODUCTS, from WooCommerce (see woocommerce.js): newest first, each with its categories, the cover
// types it can be ordered in and today's price of each
app.get('/api/products', async (req, res) => {
  try {
    res.json(await shopProducts());
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/products/:id', async (req, res) => {
  try {
    const product = await shopProduct(req.params.id);
    if (!product) return res.status(404).json({ error: 'Product not found' });
    res.json(product);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// OPTIONS: phone models (with the cover types each can be made in), design categories, and the
// store settings shoppers see (prices, shipping, announcement bar, home collections, cart offers)
app.get('/api/options', async (req, res) => {
  try {
    const [[modelRows], [categories], settings, offers] = await Promise.all([
      queryDB('SELECT * FROM phone_models ORDER BY sortOrder, id'),
      queryDB('SELECT id, name, slug, coverTypes FROM categories ORDER BY sortOrder, id'),
      loadSettings(queryDB),
      loadCartOffers(),
    ]);
    // The email setting is admin-only
    const shopSettings = { ...settings };
    delete shopSettings.notifyCustomers;
    res.json({
      coverTypes,
      coverPrices: settings.coverPrices,
      phoneModels: modelRows.map(toPhoneModel),
      categories: categories.map(toCategory),
      settings: shopSettings,
      offers,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// AUTH
app.post('/api/users/register', async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) return res.status(400).json({ error: 'All fields required' });

  try {
    const hash = await bcrypt.hash(password, 10);
    const [result] = await queryDB('INSERT INTO users (name, email, password) VALUES (?, ?, ?)', [name, email, hash]);
    const insertId = result.insertId;
    const token = jwt.sign({ id: insertId, email, is_admin: false }, JWT_SECRET, { expiresIn: '1d' });
    res.json({ token, user: { id: insertId, name, email, is_admin: false } });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return res.status(400).json({ error: 'Email already exists' });
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/users/login', async (req, res) => {
  const { email, password } = req.body;
  try {
    const [rows] = await queryDB('SELECT * FROM users WHERE email = ?', [email]);
    if (rows.length === 0) return res.status(400).json({ error: 'Invalid credentials' });
    
    const user = rows[0];
    if (!user.password) return res.status(400).json({ error: 'This account uses Google sign-in. Please continue with Google.' });
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ error: 'Invalid credentials' });

    const is_admin = user.is_admin === 1;
    const token = jwt.sign({ id: user.id, email: user.email, is_admin }, JWT_SECRET, { expiresIn: '1d' });
    res.json({ token, user: { id: user.id, name: user.name, email: user.email, is_admin } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Google sign-in / sign-up: verifies the ID token from Google Identity Services, then logs in or creates the user
app.post('/api/users/google', async (req, res) => {
  if (!googleClient) {
    return res.status(503).json({ error: 'Google sign-in not configured. Add GOOGLE_CLIENT_ID to backend/.env.' });
  }
  const { credential } = req.body;
  if (!credential) return res.status(400).json({ error: 'Missing Google credential' });

  let payload;
  try {
    const ticket = await googleClient.verifyIdToken({ idToken: credential, audience: GOOGLE_CLIENT_ID });
    payload = ticket.getPayload();
  } catch {
    return res.status(401).json({ error: 'Invalid Google credential' });
  }
  if (!payload.email || !payload.email_verified) {
    return res.status(400).json({ error: 'Your Google account email is not verified' });
  }

  const { sub: googleId, email, name } = payload;
  try {
    let [rows] = await queryDB('SELECT * FROM users WHERE google_id = ?', [googleId]);

    if (rows.length === 0) {
      [rows] = await queryDB('SELECT * FROM users WHERE email = ?', [email]);
      if (rows.length > 0) {
        if (rows[0].google_id) return res.status(409).json({ error: 'This email is linked to a different Google account' });
        // Link Google to the existing account. Its password was never email-verified (anyone could have
        // registered this address), so clear it now that Google has proven who owns the email.
        await queryDB('UPDATE users SET google_id = ?, password = NULL WHERE id = ?', [googleId, rows[0].id]);
      } else {
        const [result] = await queryDB('INSERT INTO users (name, email, google_id) VALUES (?, ?, ?)',
          [name || email.split('@')[0], email, googleId]);
        [rows] = await queryDB('SELECT * FROM users WHERE id = ?', [result.insertId]);
      }
    }

    const user = rows[0];
    const is_admin = user.is_admin === 1;
    const token = jwt.sign({ id: user.id, email: user.email, is_admin }, JWT_SECRET, { expiresIn: '1d' });
    res.json({ token, user: { id: user.id, name: user.name, email: user.email, is_admin } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET Current User
app.get('/api/users/me', authenticateToken, async (req, res) => {
  try {
    const [rows] = await queryDB('SELECT id, name, email, is_admin FROM users WHERE id = ?', [req.user.id]);
    if (rows.length === 0) return res.status(404).json({ error: 'User not found' });
    res.json({ ...rows[0], is_admin: rows[0].is_admin === 1 });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// UPDATE Current User (profile edit)
app.put('/api/users/me', authenticateToken, async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email) return res.status(400).json({ error: 'Name and email are required' });

  try {
    if (password) {
      const hash = await bcrypt.hash(password, 10);
      await queryDB('UPDATE users SET name = ?, email = ?, password = ? WHERE id = ?', [name, email, hash, req.user.id]);
    } else {
      await queryDB('UPDATE users SET name = ?, email = ? WHERE id = ?', [name, email, req.user.id]);
    }
    const [rows] = await queryDB('SELECT id, name, email, is_admin FROM users WHERE id = ?', [req.user.id]);
    res.json({ ...rows[0], is_admin: rows[0].is_admin === 1 });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return res.status(400).json({ error: 'Email already in use' });
    res.status(500).json({ error: err.message });
  }
});

// WISHLIST
app.get('/api/wishlist', authenticateToken, async (req, res) => {
  try {
    const [rows] = await queryDB('SELECT product_id FROM wishlist_items WHERE user_id = ? ORDER BY id', [req.user.id]);
    // Same shape as /api/products; products no longer in the store are left out
    res.json(await shopProductsByIds(rows.map((r) => r.product_id)));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/wishlist', authenticateToken, async (req, res) => {
  const { product_id } = req.body;
  try {
    if (!(await findProduct(product_id))) return res.status(404).json({ error: 'Product not found' });
    const [rows] = await queryDB('SELECT * FROM wishlist_items WHERE user_id = ? AND product_id = ?', [req.user.id, product_id]);
    if (rows.length > 0) return res.json({ success: true, message: 'Already in wishlist' });
    
    await queryDB('INSERT INTO wishlist_items (user_id, product_id) VALUES (?, ?)', [req.user.id, product_id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/wishlist/:productId', authenticateToken, async (req, res) => {
  try {
    await queryDB('DELETE FROM wishlist_items WHERE product_id = ? AND user_id = ?', [req.params.productId, req.user.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// What a customer sees of their own order (not the admin's private note)
const forCustomer = (order) => {
  const visible = { ...order };
  delete visible.admin_note;
  return visible;
};

// ORDERS
app.get('/api/orders', authenticateToken, async (req, res) => {
  try {
    const [orders] = await queryDB('SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC', [req.user.id]);
    const [items] = await queryDB(
      'SELECT * FROM order_items WHERE order_id IN (?)',
      [orders.length ? orders.map(o => o.id) : [0]]
    );
    const result = orders.map(order => ({
      ...forCustomer(order),
      items: items.filter(i => i.order_id === order.id)
    }));
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/orders/:id', authenticateToken, async (req, res) => {
  try {
    const [orders] = await queryDB('SELECT * FROM orders WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    if (orders.length === 0) return res.status(404).json({ error: 'Order not found' });
    const [items] = await queryDB('SELECT * FROM order_items WHERE order_id = ?', [orders[0].id]);
    res.json({ ...forCustomer(orders[0]), items });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ADDRESSES
app.get('/api/addresses', authenticateToken, async (req, res) => {
  try {
    const [rows] = await queryDB(
      'SELECT * FROM addresses WHERE user_id = ? ORDER BY is_default DESC, created_at DESC',
      [req.user.id]
    );
    res.json(rows.map(r => ({ ...r, is_default: r.is_default === 1 })));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/addresses', authenticateToken, async (req, res) => {
  const { full_name, phone, line1, line2, city, state, pincode, is_default } = req.body;
  if (!full_name || !phone || !line1 || !city || !state || !pincode) {
    return res.status(400).json({ error: 'Full name, phone, address line 1, city, state and pincode are required' });
  }
  try {
    if (is_default) {
      await queryDB('UPDATE addresses SET is_default = 0 WHERE user_id = ?', [req.user.id]);
    }
    const [result] = await queryDB(
      'INSERT INTO addresses (user_id, full_name, phone, line1, line2, city, state, pincode, is_default) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [req.user.id, full_name, phone, line1, line2 || null, city, state, pincode, is_default ? 1 : 0]
    );
    const [rows] = await queryDB('SELECT * FROM addresses WHERE id = ?', [result.insertId]);
    res.json({ ...rows[0], is_default: rows[0].is_default === 1 });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/addresses/:id', authenticateToken, async (req, res) => {
  const { full_name, phone, line1, line2, city, state, pincode, is_default } = req.body;
  if (!full_name || !phone || !line1 || !city || !state || !pincode) {
    return res.status(400).json({ error: 'Full name, phone, address line 1, city, state and pincode are required' });
  }
  try {
    if (is_default) {
      await queryDB('UPDATE addresses SET is_default = 0 WHERE user_id = ?', [req.user.id]);
    }
    const [result] = await queryDB(
      'UPDATE addresses SET full_name = ?, phone = ?, line1 = ?, line2 = ?, city = ?, state = ?, pincode = ?, is_default = ? WHERE id = ? AND user_id = ?',
      [full_name, phone, line1, line2 || null, city, state, pincode, is_default ? 1 : 0, req.params.id, req.user.id]
    );
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Address not found' });
    const [rows] = await queryDB('SELECT * FROM addresses WHERE id = ?', [req.params.id]);
    res.json({ ...rows[0], is_default: rows[0].is_default === 1 });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/addresses/:id', authenticateToken, async (req, res) => {
  try {
    await queryDB('DELETE FROM addresses WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// FRONTEND: serve the production build (npm run build) so the site and /api share one origin
const distPath = fileURLToPath(new URL('../dist', import.meta.url));
const assetsPath = path.join(distPath, 'assets') + path.sep;

// How long browsers (and a CDN in front of the site) may keep each file:
//  - dist/assets/*: the build puts a content hash in every name (index-LtuXZNBy.js), so a changed
//    file always gets a new name. Safe to keep for a year without checking back.
//  - index.html: always checked (a 304 when unchanged), so a new deploy shows up straight away.
//  - other files (logo, hero, favicon) keep their names when replaced, so only a week.
const CACHE_ASSETS = 'public, max-age=31536000, immutable';
const CACHE_HTML = 'no-cache';
const CACHE_PUBLIC = 'public, max-age=604800';

if (fs.existsSync(distPath)) {
  app.use(express.static(distPath, {
    setHeaders: (res, filePath) => {
      if (filePath.startsWith(assetsPath)) res.setHeader('Cache-Control', CACHE_ASSETS);
      else if (filePath.endsWith('.html')) res.setHeader('Cache-Control', CACHE_HTML);
      else res.setHeader('Cache-Control', CACHE_PUBLIC);
    },
  }));
  // SPA fallback: any other page GET gets index.html and React Router takes over
  app.use((req, res, next) => {
    if (req.method !== 'GET' || req.path.startsWith('/api/')) return next();
    res.sendFile(path.join(distPath, 'index.html'), { headers: { 'Cache-Control': CACHE_HTML } });
  });
}

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  warmCatalog();
});
