import crypto from 'crypto';
import express from 'express';
import Razorpay from 'razorpay';
import { queryDB, withTransaction, authenticateToken, optionalAuth, route, cleanText, isEmail } from '../http.js';
import { toPhoneModel } from '../options.js';
import { loadPricedCart, buildQuote, checkCoupon, designTypeProblem } from '../pricing.js';
import { sendNewOrderAlert } from '../mailer.js';
import { findProduct } from '../woocommerce.js';
import { coverTypes } from '../../src/utils/mockData.js';

// Shopper routes: cart, coupons, checkout and payment, reviews and the contact form.
const router = express.Router();

const RAZORPAY_KEY_ID = process.env.RAZORPAY_KEY_ID || '';
const RAZORPAY_KEY_SECRET = process.env.RAZORPAY_KEY_SECRET || '';
const razorpayConfigured = Boolean(RAZORPAY_KEY_ID && RAZORPAY_KEY_SECRET);
const razorpay = razorpayConfigured ? new Razorpay({ key_id: RAZORPAY_KEY_ID, key_secret: RAZORPAY_KEY_SECRET }) : null;
const NOT_CONFIGURED = 'Payment gateway not configured. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET to backend/.env.';

// ---------- Cart ----------

// Why this line can't be added, or null when it can
const lineProblem = async ({ product_id, brand, model, coverType }) => {
  if (!coverTypes.includes(coverType)) return 'Please choose a cover type';
  const product = await findProduct(product_id);
  if (!product) return 'This design is no longer available';
  // Only models the admin lists, in a cover type that model can be made in
  const [models] = await queryDB('SELECT * FROM phone_models WHERE brand = ? AND name = ?', [brand, model]);
  if (!models.length) return `We don't make covers for the ${brand} ${model}`;
  const phone = toPhoneModel(models[0]);
  if (!phone.available) return `Covers for the ${model} are temporarily unavailable`;
  if (!phone.coverTypes.includes(coverType)) return `The ${coverType} isn't available for the ${model}`;
  // The cover types WooCommerce sells this design in right now
  return designTypeProblem(product, coverType);
};

const addLine = async (userId, { product_id, quantity, brand, model, coverType }) => {
  const qty = Math.min(99, Math.max(1, parseInt(quantity, 10) || 1));
  const [rows] = await queryDB(
    'SELECT id FROM cart_items WHERE user_id = ? AND product_id = ? AND brand = ? AND model = ? AND coverType = ?',
    [userId, product_id, brand, model, coverType]
  );
  if (rows.length) {
    await queryDB('UPDATE cart_items SET quantity = LEAST(quantity + ?, 99) WHERE id = ?', [qty, rows[0].id]);
    return rows[0].id;
  }
  const [result] = await queryDB(
    'INSERT INTO cart_items (user_id, product_id, quantity, brand, model, coverType) VALUES (?, ?, ?, ?, ?, ?)',
    [userId, product_id, qty, brand, model, coverType]
  );
  return result.insertId;
};

// Lines are priced when read, so a price change in the admin shows up in every cart
router.get('/cart', authenticateToken, route(async (req, res) => {
  res.json(await loadPricedCart(req.user.id));
}));

router.post('/cart', authenticateToken, route(async (req, res) => {
  const problem = await lineProblem(req.body);
  if (problem) return res.status(400).json({ error: problem });
  const cartItemId = await addLine(req.user.id, req.body);
  res.json({ success: true, cartItemId });
}));

// A guest's cart (kept in the browser) moves into their account when they log in.
// Lines that can't be made any more are skipped and reported.
router.post('/cart/merge', authenticateToken, route(async (req, res) => {
  const lines = Array.isArray(req.body.items) ? req.body.items.slice(0, 50) : [];
  const skipped = [];
  for (const line of lines) {
    const item = { ...line, product_id: line.product_id || line.id };
    const problem = await lineProblem(item);
    if (problem) skipped.push({ title: line.title, problem });
    else await addLine(req.user.id, item);
  }
  res.json({ success: true, skipped });
}));

router.put('/cart/:cartItemId', authenticateToken, route(async (req, res) => {
  const qty = Math.min(99, Math.max(1, parseInt(req.body.quantity, 10) || 1));
  await queryDB('UPDATE cart_items SET quantity = ? WHERE id = ? AND user_id = ?', [qty, req.params.cartItemId, req.user.id]);
  res.json({ success: true });
}));

router.delete('/cart/:cartItemId', authenticateToken, route(async (req, res) => {
  await queryDB('DELETE FROM cart_items WHERE id = ? AND user_id = ?', [req.params.cartItemId, req.user.id]);
  res.json({ success: true });
}));

// ---------- Coupons and checkout ----------

// Checks a typed code against a subtotal (the cart page; guests too)
router.post('/coupons/check', optionalAuth, route(async (req, res) => {
  const subtotal = Number(req.body.subtotal) || 0;
  const result = await checkCoupon(req.body.code, subtotal, req.user?.id);
  if (result.error && !result.belowMinimum) return res.status(400).json({ error: result.error });
  res.json({ coupon: result.coupon, error: result.error || '' });
}));

// The payment page's summary: the server's own prices, coupon and shipping
router.post('/checkout/quote', authenticateToken, route(async (req, res) => {
  res.json(await buildQuote(req.user.id, req.body.couponCode));
}));

const ADDRESS_FIELDS = ['full_name', 'phone', 'line1', 'line2', 'city', 'state', 'pincode'];
const cleanAddress = (address) => {
  if (!address) return null;
  const out = Object.fromEntries(ADDRESS_FIELDS.map((f) => [f, cleanText(address[f], 255)]));
  const complete = out.full_name && out.phone && out.line1 && out.city && out.state && out.pincode;
  return complete ? out : null;
};

// Prices the cart on the server, then opens a Razorpay order for that exact amount. What is being paid
// for is saved against the Razorpay order id, and becomes the CoverMania order once payment is verified.
router.post('/payments/create-order', authenticateToken, route(async (req, res) => {
  if (!razorpayConfigured) return res.status(503).json({ error: NOT_CONFIGURED });
  const address = cleanAddress(req.body.address);
  if (!address) return res.status(400).json({ error: 'Shipping address is incomplete' });

  const quote = await buildQuote(req.user.id, req.body.couponCode);
  if (!quote.items.length) return res.status(400).json({ error: 'Your cart is empty' });
  const blocked = quote.items.find((item) => item.problem);
  if (blocked) return res.status(400).json({ error: `${blocked.title} (${blocked.coverType}): ${blocked.problem}` });
  if (quote.couponError) return res.status(400).json({ error: `Coupon ${String(req.body.couponCode).toUpperCase()}: ${quote.couponError}`, couponError: quote.couponError });
  if (quote.total < 1) return res.status(400).json({ error: 'The order total must be at least ₹1' });

  let order;
  try {
    order = await razorpay.orders.create({
      amount: Math.round(quote.total * 100), // paise
      currency: 'INR',
      receipt: `rcpt_${Date.now()}`,
    });
  } catch (err) {
    return res.status(502).json({ error: err.error?.description || err.message || 'Could not create payment order' });
  }

  const snapshot = {
    items: quote.items.map(({ id, title, image, quantity, brand, model, coverType, unitPrice }) =>
      ({ id, title, image, quantity, brand, model, coverType, unitPrice })),
    subtotal: quote.subtotal,
    discount: quote.discount,
    couponCode: quote.coupon?.code || null,
    shippingFee: quote.shippingFee,
    total: quote.total,
    address,
  };
  // Unpaid checkouts older than two days are dropped
  await queryDB('DELETE FROM checkout_sessions WHERE created_at < NOW() - INTERVAL 2 DAY');
  await queryDB('INSERT INTO checkout_sessions (razorpay_order_id, user_id, data) VALUES (?, ?, ?)',
    [order.id, req.user.id, JSON.stringify(snapshot)]);

  res.json({ orderId: order.id, amount: order.amount, currency: order.currency, keyId: RAZORPAY_KEY_ID, total: quote.total });
}));

const insertPaidOrder = (userId, snapshot, razorpayOrderId, razorpayPaymentId) => withTransaction(async (conn) => {
  const orderNumber = `CM${Date.now()}`;
  const a = snapshot.address;
  const [result] = await conn.query(
    `INSERT INTO orders
      (user_id, order_number, subtotal, discount, coupon_code, total, shipping_fee,
       ship_name, ship_phone, ship_line1, ship_line2, ship_city, ship_state, ship_pincode,
       razorpay_order_id, razorpay_payment_id, payment_status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'paid')`,
    [
      userId, orderNumber, snapshot.subtotal, snapshot.discount, snapshot.couponCode, snapshot.total, snapshot.shippingFee,
      a.full_name, a.phone, a.line1, a.line2 || null, a.city, a.state, a.pincode,
      razorpayOrderId, razorpayPaymentId,
    ]
  );
  const orderId = result.insertId;
  for (const item of snapshot.items) {
    await conn.query(
      'INSERT INTO order_items (order_id, product_id, title, image, priceRange, quantity, brand, model, coverType) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [orderId, item.id, item.title, item.image, `₹${Number(item.unitPrice).toFixed(2)}`, item.quantity, item.brand, item.model, item.coverType]
    );
  }
  await conn.query('DELETE FROM cart_items WHERE user_id = ?', [userId]);
  await conn.query('DELETE FROM checkout_sessions WHERE razorpay_order_id = ?', [razorpayOrderId]);
  return { orderId, orderNumber };
});

router.post('/payments/verify', authenticateToken, route(async (req, res) => {
  if (!razorpayConfigured) return res.status(503).json({ error: NOT_CONFIGURED });
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    return res.status(400).json({ error: 'Missing payment details' });
  }

  const expected = crypto.createHmac('sha256', RAZORPAY_KEY_SECRET).update(`${razorpay_order_id}|${razorpay_payment_id}`).digest('hex');
  if (expected.length !== razorpay_signature.length
    || !crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(String(razorpay_signature)))) {
    return res.status(400).json({ error: 'Payment verification failed' });
  }

  // Already turned into an order (e.g. the page sent the result twice)
  const [existing] = await queryDB('SELECT id, order_number FROM orders WHERE razorpay_order_id = ? AND user_id = ?', [razorpay_order_id, req.user.id]);
  if (existing.length) return res.json({ success: true, orderId: existing[0].id, orderNumber: existing[0].order_number });

  const [sessions] = await queryDB('SELECT data FROM checkout_sessions WHERE razorpay_order_id = ? AND user_id = ?', [razorpay_order_id, req.user.id]);
  if (!sessions.length) return res.status(404).json({ error: 'We could not find this checkout. If you were charged, please contact us with your payment id.' });
  const snapshot = JSON.parse(sessions[0].data);

  const { orderId, orderNumber } = await insertPaidOrder(req.user.id, snapshot, razorpay_order_id, razorpay_payment_id);
  res.json({ success: true, orderId, orderNumber });

  const a = snapshot.address;
  sendNewOrderAlert(
    { id: orderId, order_number: orderNumber, total: snapshot.total, ship_name: a.full_name, ship_city: a.city, ship_pincode: a.pincode },
    snapshot.items
  );
}));

// ---------- Reviews ----------

const toPublicReview = (r) => ({ id: r.id, name: r.name, rating: r.rating, body: r.body, createdAt: r.created_at });

router.get('/products/:id/reviews', route(async (req, res) => {
  const [rows] = await queryDB(
    "SELECT id, name, rating, body, created_at FROM reviews WHERE product_id = ? AND status = 'approved' ORDER BY created_at DESC",
    [req.params.id]
  );
  const average = rows.length ? rows.reduce((s, r) => s + r.rating, 0) / rows.length : 0;
  res.json({ reviews: rows.map(toPublicReview), count: rows.length, average: Math.round(average * 10) / 10 });
}));

// New reviews wait for the admin to approve them
router.post('/products/:id/reviews', optionalAuth, route(async (req, res) => {
  const name = cleanText(req.body.name, 100);
  const email = cleanText(req.body.email, 255);
  const body = cleanText(req.body.body, 3000);
  const rating = parseInt(req.body.rating, 10);
  if (!name || !body) return res.status(400).json({ error: 'Please add your name and review' });
  if (!isEmail(email)) return res.status(400).json({ error: 'Please enter a valid email' });
  if (!(rating >= 1 && rating <= 5)) return res.status(400).json({ error: 'Please pick a rating from 1 to 5 stars' });
  if (!(await findProduct(req.params.id))) return res.status(404).json({ error: 'Product not found' });

  await queryDB('INSERT INTO reviews (product_id, user_id, name, email, rating, body) VALUES (?, ?, ?, ?, ?, ?)',
    [req.params.id, req.user?.id || null, name, email, rating, body]);
  res.json({ success: true });
}));

// ---------- Contact form ----------

router.post('/messages', route(async (req, res) => {
  const name = cleanText(req.body.name, 100);
  const email = cleanText(req.body.email, 255);
  const body = cleanText(req.body.message, 5000);
  if (!name || !body) return res.status(400).json({ error: 'Please add your name and a message' });
  if (!isEmail(email)) return res.status(400).json({ error: 'Please enter a valid email' });
  await queryDB('INSERT INTO messages (name, email, body) VALUES (?, ?, ?)', [name, email, body]);
  res.json({ success: true });
}));

export default router;
