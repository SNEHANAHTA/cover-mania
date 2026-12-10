import { coupons as starterCoupons } from '../src/utils/mockData.js';

// Tables and columns for the admin tools: store settings, coupons, the checkout snapshot taken when
// payment starts, product reviews, contact messages, order tracking, paused phone models and
// per-product prices. Safe to run on every start.

const addColumn = async (pool, table, columnDef) => {
  try {
    await pool.query(`ALTER TABLE ${table} ADD COLUMN ${columnDef}`);
  } catch (err) {
    if (err.code !== 'ER_DUP_FIELDNAME') throw err;
  }
};

const tableExists = async (pool, name) => {
  const [rows] = await pool.query('SHOW TABLES LIKE ?', [name]);
  return rows.length > 0;
};

export const setupAdminTables = async (pool) => {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS settings (
      name VARCHAR(50) PRIMARY KEY,
      value TEXT
    )
  `);

  const hadCoupons = await tableExists(pool, 'coupons');
  await pool.query(`
    CREATE TABLE IF NOT EXISTS coupons (
      id INT AUTO_INCREMENT PRIMARY KEY,
      code VARCHAR(40) NOT NULL UNIQUE,
      type VARCHAR(10) NOT NULL DEFAULT 'percent',
      value DECIMAL(10,2) NOT NULL,
      min_order DECIMAL(10,2) NOT NULL DEFAULT 0,
      label VARCHAR(150),
      active BOOLEAN NOT NULL DEFAULT 1,
      show_in_cart BOOLEAN NOT NULL DEFAULT 1,
      expires_at DATE NULL,
      max_uses INT NULL,
      once_per_customer BOOLEAN NOT NULL DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);
  // The cart's three built-in offers become editable coupons
  if (!hadCoupons && starterCoupons.length) {
    await pool.query(
      'INSERT INTO coupons (code, type, value, min_order, label) VALUES ?',
      [starterCoupons.map((c) => [c.code, c.type, c.value, c.minOrder, c.label])]
    );
  }

  // What the customer is paying for, saved when the Razorpay order is created and turned into the
  // real order once the payment is verified (so prices and coupons are never taken from the browser)
  await pool.query(`
    CREATE TABLE IF NOT EXISTS checkout_sessions (
      razorpay_order_id VARCHAR(100) PRIMARY KEY,
      user_id INT NOT NULL,
      data MEDIUMTEXT NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS reviews (
      id INT AUTO_INCREMENT PRIMARY KEY,
      product_id VARCHAR(100) NOT NULL,
      user_id INT NULL,
      name VARCHAR(100) NOT NULL,
      email VARCHAR(255) NOT NULL,
      rating TINYINT NOT NULL,
      body TEXT NOT NULL,
      status VARCHAR(20) NOT NULL DEFAULT 'pending',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX (product_id)
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS messages (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(100) NOT NULL,
      email VARCHAR(255) NOT NULL,
      body TEXT NOT NULL,
      is_read BOOLEAN NOT NULL DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  for (const columnDef of [
    'subtotal DECIMAL(10,2) NULL',
    'discount DECIMAL(10,2) NOT NULL DEFAULT 0',
    'coupon_code VARCHAR(40) NULL',
    'courier VARCHAR(100) NULL',
    'tracking_number VARCHAR(100) NULL',
    'tracking_url VARCHAR(500) NULL',
    'admin_note TEXT NULL',
  ]) {
    await addColumn(pool, 'orders', columnDef);
  }

  // A paused model stays in the admin list but shoppers can't pick it
  await addColumn(pool, 'phone_models', 'available BOOLEAN NOT NULL DEFAULT 1');
  // JSON list of the cover types a category's designs can be made in; NULL = any (e.g. Transparent: Soft only)
  await addColumn(pool, 'categories', 'coverTypes TEXT NULL');
  // { "Glass Cover": 449 } overrides the store's price for that cover type
  await addColumn(pool, 'products', 'coverPrices TEXT NULL');
};
