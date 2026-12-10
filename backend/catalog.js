import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// The product catalogue imported from the WordPress store (see scripts/import-wordpress.js).
// It seeds an empty products table, and the import script upserts it into an existing one.
const here = path.dirname(fileURLToPath(import.meta.url));
export const CATALOG_FILE = path.join(here, 'data', 'products.json');

// Columns that hold JSON arrays, stored as TEXT
const JSON_COLUMNS = ['images', 'specs', 'tags'];

export const PRODUCT_COLUMNS = [
  'id', 'title', 'priceRange', 'image', 'discount', 'isTopDrop',
  'sku', 'shortDescription', 'descriptionHtml', 'specs', 'images', 'tags', 'sortOrder',
];

export const loadCatalog = () => {
  if (!fs.existsSync(CATALOG_FILE)) return [];
  return JSON.parse(fs.readFileSync(CATALOG_FILE, 'utf8'));
};

const toRowValues = (product) => PRODUCT_COLUMNS.map((col) => {
  const value = product[col];
  if (JSON_COLUMNS.includes(col)) return value == null ? null : JSON.stringify(value);
  if (col === 'isTopDrop') return value ? 1 : 0;
  return value ?? null;
});

// Insert products, or refresh the ones already there (matched by id)
export const upsertProducts = async (conn, products) => {
  const cols = PRODUCT_COLUMNS.join(', ');
  const placeholders = PRODUCT_COLUMNS.map(() => '?').join(', ');
  const updates = PRODUCT_COLUMNS.filter((c) => c !== 'id').map((c) => `${c} = VALUES(${c})`).join(', ');
  for (const product of products) {
    await conn.query(
      `INSERT INTO products (${cols}) VALUES (${placeholders}) ON DUPLICATE KEY UPDATE ${updates}`,
      toRowValues(product)
    );
  }
};

const parseJsonList = (value) => {
  if (value == null) return [];
  if (typeof value !== 'string') return value;
  try {
    return JSON.parse(value);
  } catch {
    return [];
  }
};

// products row -> API shape (booleans and JSON arrays decoded)
export const toProduct = (row) => {
  const product = { ...row, isTopDrop: row.isTopDrop === 1 || row.isTopDrop === true };
  for (const col of JSON_COLUMNS) {
    if (col in row) product[col] = parseJsonList(row[col]);
  }
  return product;
};
