import { phoneBrands, phoneModels, coverTypes } from '../src/utils/mockData.js';

// Phone models (what the product page's brand / model dropdowns offer, and which cover types
// each model can be made in) and design categories (Anime, Spider-Man, Transparent, ...).
// Both are managed by the admin; this module creates their tables and holds the shared helpers.

// Categories made the first time the categories table is created, each filled with the products
// whose title, short description or spec values contain one of its words. These are the Shop's
// old built-in "Style" filters, so the Shop keeps working the same until the admin changes them.
const STARTER_CATEGORIES = [
  { name: 'Aesthetic', words: /aesthetic/ },
  { name: 'Anime', words: /anime|manga/ },
  { name: 'Cute', words: /cute|kawaii/ },
  { name: 'Floral', words: /floral|flower|daisy|tulip|sunflower|botanical/ },
  { name: 'Spider-Man', words: /spider/ },
  { name: 'Superhero', words: /superhero|marvel|avengers|iron man|spider/ },
  { name: 'Abstract', words: /abstract/ },
  { name: 'Retro & Vintage', words: /retro|vintage/ },
  { name: 'Custom & Name', words: /custom|personali[sz]ed/ },
];

// "Retro & Vintage" -> "retro-vintage"
export const slugify = (str) => String(str).toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

// Trims and collapses inner whitespace
export const cleanName = (value) => String(value ?? '').replace(/\s+/g, ' ').trim();

// Keeps the known cover types, in the store's order ("Glass Cover", "Hard Cover", "Soft Cover")
export const cleanCoverTypes = (list) => (Array.isArray(list) ? coverTypes.filter((type) => list.includes(type)) : []);

// A list of category ids from a request body; null when the body doesn't mention categories at all
export const cleanIdList = (list) => (Array.isArray(list) ? [...new Set(list.map(Number).filter(Number.isInteger))] : null);

const parseList = (value) => {
  try {
    const list = JSON.parse(value);
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
};

// A category's cover types from the database: null = any type, otherwise the only types its designs
// can be made in (e.g. Transparent: ["Soft Cover"]). A list naming every type means no limit.
export const parseCategoryTypes = (value) => {
  if (value == null || value === '') return null;
  const types = cleanCoverTypes(parseList(value));
  return types.length && types.length < coverTypes.length ? types : null;
};

// categories row -> API shape
export const toCategory = (row) => ({ id: row.id, name: row.name, slug: row.slug, coverTypes: parseCategoryTypes(row.coverTypes) });

// category id -> its cover types, for the categories that limit them
export const loadCategoryTypeLimits = async (query) => {
  const [rows] = await query('SELECT id, coverTypes FROM categories WHERE coverTypes IS NOT NULL');
  const limits = new Map();
  for (const row of rows) {
    const types = parseCategoryTypes(row.coverTypes);
    if (types) limits.set(row.id, types);
  }
  return limits;
};

// The cover types a design can be made in: the ones every limiting category it's in allows.
// A design in no limiting category can be made in all of them. [] = its categories contradict each other.
export const designCoverTypes = (categoryIds, limits) =>
  (categoryIds || []).reduce((types, id) => (limits.has(id) ? types.filter((t) => limits.get(id).includes(t)) : types), coverTypes);

// ["Glass Cover", "Soft Cover"] -> "Glass or Soft Cover"
export const coverTypeWords = (types) => {
  const names = types.map((t) => t.replace(/ Cover$/, ''));
  return `${names.length > 1 ? `${names.slice(0, -1).join(', ')} or ${names.at(-1)}` : names[0]} Cover`;
};

// phone_models row -> API shape
// `available: false` = paused by the admin: listed, but shoppers can't pick it
export const toPhoneModel = (row) => ({
  id: row.id, brand: row.brand, name: row.name, coverTypes: parseList(row.coverTypes), available: row.available !== 0 && row.available !== false,
});

const tableExists = async (pool, name) => {
  const [rows] = await pool.query('SHOW TABLES LIKE ?', [name]);
  return rows.length > 0;
};

const productText = (product) => [
  product.title,
  product.shortDescription,
  ...parseList(product.specs).map((spec) => spec?.value),
].filter(Boolean).join(' ').toLowerCase();

// Creates the tables. Starter data goes in only when a table is new, so models or categories the
// admin deletes don't come back on the next server start. Run after the products table is seeded.
export const setupOptionTables = async (pool) => {
  const hadModels = await tableExists(pool, 'phone_models');
  await pool.query(`
    CREATE TABLE IF NOT EXISTS phone_models (
      id INT AUTO_INCREMENT PRIMARY KEY,
      brand VARCHAR(100) NOT NULL,
      name VARCHAR(100) NOT NULL,
      coverTypes TEXT NOT NULL,
      sortOrder INT NOT NULL DEFAULT 0,
      UNIQUE KEY brand_model (brand, name)
    )
  `);
  if (!hadModels) {
    const rows = phoneBrands.flatMap((brand) => (phoneModels[brand] || []).map((name) => [brand, name]));
    if (rows.length) {
      await pool.query(
        'INSERT INTO phone_models (brand, name, coverTypes, sortOrder) VALUES ?',
        [rows.map(([brand, name], i) => [brand, name, JSON.stringify(coverTypes), i])]
      );
    }
    console.log(`Seeded ${rows.length} phone models (every cover type allowed).`);
  }

  const hadCategories = await tableExists(pool, 'categories');
  await pool.query(`
    CREATE TABLE IF NOT EXISTS categories (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(100) NOT NULL,
      slug VARCHAR(120) NOT NULL UNIQUE,
      sortOrder INT NOT NULL DEFAULT 0
    )
  `);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS product_categories (
      product_id VARCHAR(100) NOT NULL,
      category_id INT NOT NULL,
      PRIMARY KEY (product_id, category_id),
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
      FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE
    )
  `);
  if (!hadCategories) {
    const [products] = await pool.query('SELECT id, title, shortDescription, specs FROM products');
    const links = [];
    for (const [i, category] of STARTER_CATEGORIES.entries()) {
      const [result] = await pool.query(
        'INSERT INTO categories (name, slug, sortOrder) VALUES (?, ?, ?)',
        [category.name, slugify(category.name), i]
      );
      products
        .filter((product) => category.words.test(productText(product)))
        .forEach((product) => links.push([product.id, result.insertId]));
    }
    if (links.length) await pool.query('INSERT INTO product_categories (product_id, category_id) VALUES ?', [links]);
    console.log(`Seeded ${STARTER_CATEGORIES.length} categories with ${links.length} product links.`);
  }
};

// product id -> [category ids], in category order. Pass a product id to load just that product.
export const loadProductCategoryIds = async (query, productId) => {
  const [rows] = await query(
    `SELECT pc.product_id, pc.category_id
     FROM product_categories pc JOIN categories c ON c.id = pc.category_id
     ${productId ? 'WHERE pc.product_id = ?' : ''}
     ORDER BY c.sortOrder, c.id`,
    productId ? [productId] : []
  );
  const map = new Map();
  for (const row of rows) {
    if (!map.has(row.product_id)) map.set(row.product_id, []);
    map.get(row.product_id).push(row.category_id);
  }
  return map;
};

// Replaces a product's categories (unknown ids are skipped)
export const setProductCategories = async (pool, productId, categoryIds) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    await conn.query('DELETE FROM product_categories WHERE product_id = ?', [productId]);
    if (categoryIds.length) {
      await conn.query(
        'INSERT INTO product_categories (product_id, category_id) SELECT ?, id FROM categories WHERE id IN (?)',
        [productId, categoryIds]
      );
    }
    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
};
