// Imports the product catalogue from the WordPress / WooCommerce store into this project.
//
//   - Images      -> Cloudinary (a 1024px copy for the gallery, a 600px copy for cards), at the
//                    root of the account with the file name as public ID. Nothing is saved locally.
//                    The products store /products/<slug>/<file> paths, which the app turns into
//                    Cloudinary URLs (src/utils/cloudinary.js).
//   - Product data -> backend/data/products.json (also seeds an empty database)
//   - Database    -> upserts every product into the MySQL `products` table and removes the
//                    old placeholder products.
//
// Needs CLOUDINARY_URL in backend/.env (see backend/cloudinary.js).
// Run from backend/:   npm run import:wp              fetch, upload new images, update the DB
//                      npm run import:wp -- --no-db   everything except the database step
//
// Safe to re-run: images already on Cloudinary are skipped and products are updated in place.
// Uses the store's public endpoints (WooCommerce Store API and the WordPress media API), no login.

import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { COVER_PRICES } from '../../src/utils/mockData.js';
import { CATALOG_FILE, upsertProducts } from '../catalog.js';
import { cloudinaryConfig, imageExists, uploadImage } from '../cloudinary.js';
import { decodeEntities, textOf } from '../richText.js';
import { cleanDescription } from '../wpDescription.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
dotenv.config({ path: path.join(ROOT, 'backend', '.env') });

const SITE = (process.env.WP_SITE_URL || 'https://covermania.in').replace(/\/$/, '');
const USER_AGENT = 'Mozilla/5.0 (compatible; catalog-import)';
const SKIP_DB = process.argv.includes('--no-db');

// The demo products the project shipped with; the real catalogue replaces them
const PLACEHOLDER_IDS = [
  'retro-aesthetic-1', 'powerpuff-girls-1', 'breathe-aesthetic-1',
  'sun-tarot-1', 'tulip-flower-1', 'believe-yourself-1',
];

const prices = Object.values(COVER_PRICES);
const formatINR = (n) => `₹${n.toFixed(2)}`;
// What the app actually charges (price depends on the cover type picked)
const PRICE_RANGE = `${formatINR(Math.min(...prices))} - ${formatINR(Math.max(...prices))}`;

// ---------------------------------------------------------------- fetching

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Retries network errors, 5xx and 429; any other HTTP error fails straight away
async function request(url, { accept = 'application/json', attempts = 3 } = {}) {
  let lastError;
  for (let attempt = 1; attempt <= attempts; attempt++) {
    let res;
    try {
      res = await fetch(url, { headers: { 'User-Agent': USER_AGENT, Accept: accept } });
    } catch (err) {
      lastError = err;
    }
    if (res) {
      if (res.ok) return res;
      lastError = new Error(`HTTP ${res.status} for ${url}`);
      if (res.status < 500 && res.status !== 429) throw lastError;
    }
    if (attempt < attempts) await sleep(1000 * attempt);
  }
  throw lastError;
}

async function fetchAllPages(endpoint) {
  const items = [];
  for (let page = 1, totalPages = 1; page <= totalPages; page++) {
    const sep = endpoint.includes('?') ? '&' : '?';
    const res = await request(`${SITE}${endpoint}${sep}per_page=100&page=${page}`);
    totalPages = Number(res.headers.get('x-wp-totalpages')) || 1;
    items.push(...(await res.json()));
  }
  return items;
}

async function fetchMedia(ids) {
  const media = new Map();
  for (let i = 0; i < ids.length; i += 100) {
    const batch = ids.slice(i, i + 100);
    const res = await request(
      `${SITE}/wp-json/wp/v2/media?include=${batch.join(',')}&per_page=100&_fields=id,source_url,media_details`
    );
    for (const item of await res.json()) media.set(item.id, item);
  }
  return media;
}

// ---------------------------------------------------------------- images

const safeFileName = (url) => {
  const name = decodeURIComponent(new URL(url).pathname.split('/').pop() || 'image');
  return name.replace(/[^a-zA-Z0-9._-]+/g, '-');
};

const IMAGE_EXT = /\.(webp|jpe?g|png|gif|avif)$/i;

// Cloudinary public ID: the file name without its extension (as for the photos already uploaded)
const publicIdOf = (file) => file.replace(IMAGE_EXT, '');

// Fetches each photo from the store and uploads it to Cloudinary, skipping ones already there
async function uploadAll(jobs, concurrency = 4) {
  const stats = { uploaded: 0, skipped: 0, failed: [], bytes: 0 };
  let next = 0;
  const worker = async () => {
    while (next < jobs.length) {
      const job = jobs[next++];
      try {
        if (await imageExists(job.publicId)) { stats.skipped++; continue; }
        const res = await request(job.url, { accept: 'image/*' });
        const type = res.headers.get('content-type') || '';
        if (!type.startsWith('image/')) throw new Error(`not an image (${type})`);
        const body = Buffer.from(await res.arrayBuffer());
        await uploadImage(body, type, { publicId: job.publicId, tags: 'covermania,catalog-import' });
        stats.uploaded++;
        stats.bytes += body.length;
      } catch (err) {
        stats.failed.push(`${job.url}: ${err.message}`);
      }
    }
  };
  await Promise.all(Array.from({ length: concurrency }, worker));
  return stats;
}

// ---------------------------------------------------------------- main

async function main() {
  if (!cloudinaryConfig()) {
    throw new Error('Product photos are uploaded to Cloudinary: add CLOUDINARY_URL to backend/.env first');
  }
  console.log(`Fetching products from ${SITE} ...`);
  const raw = await fetchAllPages('/wp-json/wc/store/v1/products?orderby=date&order=desc');
  const featured = new Set((await fetchAllPages('/wp-json/wc/store/v1/products?featured=true')).map((p) => p.id));
  console.log(`  ${raw.length} products, ${featured.size} featured`);

  const imageIds = [...new Set(raw.flatMap((p) => p.images.map((img) => img.id)))];
  const media = await fetchMedia(imageIds);
  console.log(`  ${imageIds.length} images (${media.size} with size info)`);

  const slugs = new Set(raw.map((p) => p.slug));
  // Collections that only some designs belong to (every design is listed under every phone brand)
  const categoryCounts = new Map();
  raw.forEach((p) => p.categories.forEach((c) => categoryCounts.set(c.id, (categoryCounts.get(c.id) || 0) + 1)));

  const jobs = [];
  const notes = { priceDiffers: [], footerCut: 0, specCards: 0 };

  const products = raw.map((p, index) => {
    const slug = p.slug.replace(/[^a-z0-9-]/gi, '-');
    const title = decodeEntities(p.name);

    const images = p.images.map((img) => {
      const info = media.get(img.id);
      const sizes = info?.media_details?.sizes || {};
      const full = info?.source_url || img.src;
      const largeUrl = sizes.large?.source_url || sizes['1536x1536']?.source_url || full;
      const smallUrl = sizes.woocommerce_single?.source_url || sizes.medium_large?.source_url || largeUrl;
      const entry = { src: '', thumb: '', alt: decodeEntities(img.alt || '').trim() || title };
      for (const [key, url] of [['src', largeUrl], ['thumb', smallUrl]]) {
        const file = safeFileName(url);
        if (!IMAGE_EXT.test(file)) continue;
        jobs.push({ url, publicId: publicIdOf(file) });
        entry[key] = `/products/${slug}/${file}`;
      }
      entry.thumb ||= entry.src;
      entry.src ||= entry.thumb;
      return entry;
    }).filter((img) => img.src);

    const { descriptionHtml, specs, footerCut } = cleanDescription(p.description, { site: SITE, slugs });
    if (footerCut) notes.footerCut++;
    if (specs.length) notes.specCards++;

    const regular = Number(p.prices.regular_price);
    const sale = Number(p.prices.sale_price);
    const discount = p.on_sale && regular > sale ? `-${Math.round((1 - sale / regular) * 100)}%` : null;

    const unit = 10 ** (p.prices.currency_minor_unit ?? 2);
    const range = p.prices.price_range;
    const wpPrice = range
      ? `${formatINR(range.min_amount / unit)} - ${formatINR(range.max_amount / unit)}`
      : formatINR(p.prices.price / unit);
    if (wpPrice !== PRICE_RANGE) notes.priceDiffers.push(`${title}: ${wpPrice}`);

    const collections = p.categories
      .filter((c) => categoryCounts.get(c.id) <= raw.length / 2)
      .map((c) => decodeEntities(c.name));
    const tags = [...new Set([...collections, ...p.tags.map((t) => decodeEntities(t.name))])];

    return {
      id: slug,
      title,
      sku: p.sku || null,
      priceRange: PRICE_RANGE,
      discount,
      isTopDrop: featured.has(p.id),
      image: images[0]?.thumb || null,
      images,
      shortDescription: textOf(p.short_description) || null,
      descriptionHtml: descriptionHtml || null,
      specs,
      tags,
      sortOrder: index,
    };
  });

  // Photos share one flat namespace on Cloudinary, so two different photos with the same file
  // name would show the same picture. Each run covers the whole catalogue, so this catches them all.
  const byId = new Map();
  for (const job of jobs) byId.set(job.publicId, [...new Set([...(byId.get(job.publicId) || []), job.url])]);
  const clashes = [...byId].filter(([, urls]) => urls.length > 1);
  if (clashes.length) {
    console.warn(`  ${clashes.length} file names are used by different photos (only the first is uploaded):`);
    clashes.forEach(([id, urls]) => console.warn(`    ${id}: ${urls.join(' | ')}`));
    process.exitCode = 1;
  }

  console.log('Uploading new images to Cloudinary ...');
  const uniqueJobs = [...new Map(jobs.map((j) => [j.publicId, j])).values()];
  const stats = await uploadAll(uniqueJobs);
  console.log(`  ${stats.uploaded} uploaded (${(stats.bytes / 1048576).toFixed(1)} MB), ${stats.skipped} already on Cloudinary`);
  if (stats.failed.length) {
    console.warn(`  ${stats.failed.length} failed:\n    ${stats.failed.join('\n    ')}`);
    process.exitCode = 1;
  }

  await fs.mkdir(path.dirname(CATALOG_FILE), { recursive: true });
  await fs.writeFile(CATALOG_FILE, `${JSON.stringify(products, null, 2)}\n`);
  console.log(`Wrote ${products.length} products to ${path.relative(ROOT, CATALOG_FILE)}`);
  console.log(`  shared footer removed from ${notes.footerCut} descriptions, spec cards for ${notes.specCards}`);
  if (notes.priceDiffers.length) {
    console.log(`  ${notes.priceDiffers.length} products are priced differently on WordPress than this app's ${PRICE_RANGE} by cover type:`);
    notes.priceDiffers.forEach((line) => console.log(`    ${line}`));
  }

  if (SKIP_DB) return;

  const db = await import('../db.js');
  await db.dbReady;
  const pool = db.default();
  if (!pool) throw new Error('Could not connect to MySQL; check backend/.env');
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    await upsertProducts(conn, products);
    const [removed] = await conn.query('DELETE FROM products WHERE id IN (?)', [PLACEHOLDER_IDS]);
    await conn.commit();
    console.log(`Database: ${products.length} products saved, ${removed.affectedRows} placeholder products removed`);
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
    await db.closeDb();
  }
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
