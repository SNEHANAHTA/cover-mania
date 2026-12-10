import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import { loadCatalog, upsertProducts } from './catalog.js';
import { setupOptionTables } from './options.js';
import { setupAdminTables } from './adminSchema.js';

dotenv.config();

// Create connection without database first to ensure it exists
const createDbPool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASS || '',
});

let pool;

async function initDb() {
  try {
    // Create database if not exists
    await createDbPool.query(`CREATE DATABASE IF NOT EXISTS \`${process.env.DB_NAME || 'covermania'}\``);
    
    // Now create the actual pool
    pool = mysql.createPool({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASS || '',
      database: process.env.DB_NAME || 'covermania',
      waitForConnections: true,
      connectionLimit: 10,
    });

    console.log('Connected to MySQL database.');

    // Users Table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255),
        google_id VARCHAR(255) UNIQUE,
        is_admin BOOLEAN DEFAULT 0
      )
    `);
    try {
      await pool.query('ALTER TABLE users ADD COLUMN is_admin BOOLEAN DEFAULT 0');
    } catch (err) {
      if (err.code !== 'ER_DUP_FIELDNAME') throw err;
    }
    // Google sign-in users have no password, so it must be nullable
    await pool.query('ALTER TABLE users MODIFY password VARCHAR(255) NULL');
    try {
      await pool.query('ALTER TABLE users ADD COLUMN google_id VARCHAR(255) UNIQUE');
    } catch (err) {
      if (err.code !== 'ER_DUP_FIELDNAME') throw err;
    }

    // Products Table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS products (
        id VARCHAR(100) PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        priceRange VARCHAR(100),
        image VARCHAR(255),
        discount VARCHAR(50),
        isTopDrop BOOLEAN
      )
    `);
    // Gallery, description and catalogue order, filled by the WordPress import
    const productColumns = [
      'sku VARCHAR(100)',
      'shortDescription TEXT',
      'descriptionHtml MEDIUMTEXT',
      'specs TEXT',
      'images TEXT',
      'tags TEXT',
      'sortOrder INT',
    ];
    for (const columnDef of productColumns) {
      try {
        await pool.query(`ALTER TABLE products ADD COLUMN ${columnDef}`);
      } catch (err) {
        if (err.code !== 'ER_DUP_FIELDNAME') throw err;
      }
    }

    // Cart Items Table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS cart_items (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT,
        product_id VARCHAR(100),
        quantity INT DEFAULT 1,
        brand VARCHAR(100),
        model VARCHAR(100),
        coverType VARCHAR(100),
        priceRange VARCHAR(50),
        FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE,
        INDEX (product_id)
      )
    `);
    try {
      await pool.query('ALTER TABLE cart_items ADD COLUMN priceRange VARCHAR(50)');
    } catch (err) {
      if (err.code !== 'ER_DUP_FIELDNAME') throw err;
    }
    // Backfill any pre-existing cart rows that predate per-item pricing
    await pool.query(
      "UPDATE cart_items SET priceRange = CONCAT('₹', IF(coverType = 'Glass Cover', '399.00', '299.00')) WHERE priceRange IS NULL"
    );

    // Wishlist Items Table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS wishlist_items (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT,
        product_id VARCHAR(100),
        FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE,
        INDEX (product_id)
      )
    `);

    // Addresses Table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS addresses (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT,
        full_name VARCHAR(255) NOT NULL,
        phone VARCHAR(20) NOT NULL,
        line1 VARCHAR(255) NOT NULL,
        line2 VARCHAR(255),
        city VARCHAR(100) NOT NULL,
        state VARCHAR(100) NOT NULL,
        pincode VARCHAR(20) NOT NULL,
        is_default BOOLEAN DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
      )
    `);

    // Orders Table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS orders (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT,
        order_number VARCHAR(50) UNIQUE NOT NULL,
        total DECIMAL(10,2) DEFAULT 0,
        shipping_fee DECIMAL(10,2) DEFAULT 0,
        status VARCHAR(50) DEFAULT 'Processing',
        ship_name VARCHAR(255),
        ship_phone VARCHAR(20),
        ship_line1 VARCHAR(255),
        ship_line2 VARCHAR(255),
        ship_city VARCHAR(100),
        ship_state VARCHAR(100),
        ship_pincode VARCHAR(20),
        razorpay_order_id VARCHAR(100),
        razorpay_payment_id VARCHAR(100),
        payment_status VARCHAR(20) DEFAULT 'pending',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
      )
    `);

    // Backfill columns for pre-existing orders tables created before payments were added
    const orderColumns = [
      'shipping_fee DECIMAL(10,2) DEFAULT 0',
      'ship_name VARCHAR(255)',
      'ship_phone VARCHAR(20)',
      'ship_line1 VARCHAR(255)',
      'ship_line2 VARCHAR(255)',
      'ship_city VARCHAR(100)',
      'ship_state VARCHAR(100)',
      'ship_pincode VARCHAR(20)',
      'razorpay_order_id VARCHAR(100)',
      'razorpay_payment_id VARCHAR(100)',
      "payment_status VARCHAR(20) DEFAULT 'pending'",
    ];
    for (const columnDef of orderColumns) {
      try {
        await pool.query(`ALTER TABLE orders ADD COLUMN ${columnDef}`);
      } catch (err) {
        if (err.code !== 'ER_DUP_FIELDNAME') throw err;
      }
    }

    // Order Items Table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS order_items (
        id INT AUTO_INCREMENT PRIMARY KEY,
        order_id INT,
        product_id VARCHAR(100),
        title VARCHAR(255),
        image VARCHAR(255),
        priceRange VARCHAR(100),
        quantity INT DEFAULT 1,
        brand VARCHAR(100),
        model VARCHAR(100),
        coverType VARCHAR(100),
        FOREIGN KEY(order_id) REFERENCES orders(id) ON DELETE CASCADE
      )
    `);

    // Seed products from the imported WordPress catalogue (backend/data/products.json)
    const [rows] = await pool.query('SELECT COUNT(*) as count FROM products');
    const catalog = rows[0].count === 0 ? loadCatalog() : [];
    if (catalog.length > 0) {
      console.log('Seeding products table...');
      const connection = await pool.getConnection();
      try {
        await connection.beginTransaction();
        await upsertProducts(connection, catalog);
        await connection.commit();
        console.log('Seeded products successfully.');
      } catch (err) {
        await connection.rollback();
        throw err;
      } finally {
        connection.release();
      }
    }

    // Phone models + categories (admin-managed); after the products seed, as categories link to products
    await setupOptionTables(pool);
    // Settings, coupons, reviews, messages, order tracking (admin tools)
    await setupAdminTables(pool);

    // Products come from WooCommerce now (woocommerce.js), so cart, wishlist and review rows name a
    // product by its WooCommerce slug and can't point at the old products table
    await dropProductForeignKeys(pool, ['cart_items', 'wishlist_items', 'reviews']);

  } catch (error) {
    console.error('Database initialization error:', error.message);
  }
}

// Removes the foreign keys from these tables to products(id); does nothing once they're gone.
// The index MySQL made for each one stays.
async function dropProductForeignKeys(pool, tables) {
  const [keys] = await pool.query(
    `SELECT TABLE_NAME AS tableName, CONSTRAINT_NAME AS name
     FROM information_schema.KEY_COLUMN_USAGE
     WHERE TABLE_SCHEMA = DATABASE() AND REFERENCED_TABLE_NAME = 'products' AND TABLE_NAME IN (?)`,
    [tables]
  );
  for (const key of keys) {
    await pool.query(`ALTER TABLE \`${key.tableName}\` DROP FOREIGN KEY \`${key.name}\``);
    console.log(`Dropped foreign key ${key.tableName}.${key.name} (products now come from WooCommerce).`);
  }
}

// Init on module load; scripts can await dbReady before using the pool
export const dbReady = initDb();

export const closeDb = async () => {
  await pool?.end();
  await createDbPool.end();
};

export default () => pool;
