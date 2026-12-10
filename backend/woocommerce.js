import axios from 'axios';
import { coverTypes } from '../src/utils/mockData.js';
import { decodeEntities, textOf } from './richText.js';
import { cleanDescription } from './wpDescription.js';
import { formatRupeesLabel, priceRangeLabel } from './settings.js';

// The shop's product catalogue, read live from the WooCommerce store. WooCommerce is the source of
// truth: products, prices, stock, photos and descriptions are all edited in WordPress admin, and the
// photos are served from the store's own media library.
//
// Configure in backend/.env (WooCommerce -> Settings -> Advanced -> REST API):
//   WC_STORE_URL=https://covermania.in
//   WC_CONSUMER_KEY=ck_...
//   WC_CONSUMER_SECRET=cs_...
//   WC_CACHE_SECONDS=300   optional: how long a loaded catalogue is used before it's refreshed
// The keys stay on this server. The store must be on HTTPS: WooCommerce only accepts the keys as
// Basic auth over HTTPS.
//
// Three endpoints are read, with axios:
//   - REST API v3 /products (with the keys): the full record of every published product
//   - Store API /products?type=variation (public): every variation's price and stock, 100 per page,
//     instead of one /variations request per product
//   - WordPress /media (public): the resized copies WordPress made of each photo
// The result is kept in memory. Once it's older than WC_CACHE_SECONDS the next request still gets it
// straight away and a fresh copy is loaded in the background, so edits made in WooCommerce show up
// within a few minutes.

const PRODUCT_FIELDS = [
  'id', 'name', 'slug', 'permalink', 'type', 'featured', 'description', 'short_description', 'sku',
  'price', 'regular_price', 'purchasable', 'stock_status', 'categories', 'tags', 'images', 'attributes',
].join(',');

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

let clients = null;

const getClients = () => {
  if (clients) return clients;
  const site = (process.env.WC_STORE_URL || '').trim().replace(/\/+$/, '');
  const key = (process.env.WC_CONSUMER_KEY || '').trim();
  const secret = (process.env.WC_CONSUMER_SECRET || '').trim();
  if (!site || !key || !secret) {
    throw new Error('WooCommerce is not configured: add WC_STORE_URL, WC_CONSUMER_KEY and WC_CONSUMER_SECRET to backend/.env');
  }
  const common = { timeout: 20000, headers: { Accept: 'application/json', 'User-Agent': 'CoverMania storefront' } };
  clients = {
    site,
    rest: axios.create({ ...common, baseURL: `${site}/wp-json/wc/v3`, auth: { username: key, password: secret } }),
    store: axios.create({ ...common, baseURL: `${site}/wp-json/wc/store/v1` }),
    wp: axios.create({ ...common, baseURL: `${site}/wp-json/wp/v2` }),
  };
  return clients;
};

// The error to show for a failed request (never includes the keys)
const describeError = (err, url) => {
  const status = err.response?.status;
  const detail = typeof err.response?.data?.message === 'string' ? ` - ${textOf(err.response.data.message)}` : '';
  return new Error(`WooCommerce ${url}: ${status ? `HTTP ${status}` : err.code || err.message}${detail}`);
};

// Retries network errors, 5xx and 429; any other HTTP error fails straight away
const get = async (client, url, params, attempts = 3) => {
  for (let attempt = 1; ; attempt++) {
    try {
      return await client.get(url, { params });
    } catch (err) {
      const status = err.response?.status;
      const retryable = !status || status >= 500 || status === 429;
      if (!retryable || attempt >= attempts) throw describeError(err, url);
      await sleep(1000 * attempt);
    }
  }
};

// Every item of a paged WordPress endpoint (100 per page; pages after the first load in parallel)
const getAllPages = async (client, url, params = {}) => {
  const first = await get(client, url, { ...params, per_page: 100, page: 1 });
  const totalPages = Number(first.headers['x-wp-totalpages']) || 1;
  const rest = await Promise.all(
    Array.from({ length: totalPages - 1 }, (_, i) => get(client, url, { ...params, per_page: 100, page: i + 2 }))
  );
  return [first, ...rest].flatMap((res) => (Array.isArray(res.data) ? res.data : []));
};

// ---------- Photos ----------

// Attachment id -> { src, thumb } (the 1024px copy for the gallery, the 600px one for cards).
// Kept between refreshes: WordPress doesn't change an uploaded photo's files.
const photoSizes = new Map();

const loadPhotoSizes = async (ids) => {
  const missing = [...new Set(ids)].filter((id) => id && !photoSizes.has(id));
  const { wp } = getClients();
  for (let i = 0; i < missing.length; i += 100) {
    const batch = missing.slice(i, i + 100);
    const items = await getAllPages(wp, '/media', { include: batch.join(','), _fields: 'id,source_url,media_details' });
    for (const item of items) {
      const sizes = item.media_details?.sizes || {};
      const src = sizes.large?.source_url || sizes['1536x1536']?.source_url || item.source_url;
      const thumb = sizes.woocommerce_single?.source_url || sizes.medium_large?.source_url || src;
      if (src) photoSizes.set(item.id, { src, thumb });
    }
  }
};

// A product image from the REST API -> { src, thumb, alt }. Without size info (the media request
// failed) the original upload is used for both.
const toPhoto = (img, title) => {
  const sizes = photoSizes.get(img.id) || { src: img.src, thumb: img.src };
  return { src: sizes.src, thumb: sizes.thumb, alt: decodeEntities(img.alt || '').trim() || title };
};

// ---------- Prices and cover types ----------

// "Glass Cover" -> "Glass Cover" (as the store spells it), anything else -> undefined
const knownCoverType = (value) => {
  const name = decodeEntities(String(value || '')).trim().toLowerCase();
  return coverTypes.find((type) => type.toLowerCase() === name);
};

// A Store API variation's label ("Cover Type: Hard Cover") -> "Hard Cover"
const coverTypeOfLabel = (label) => {
  const pairs = String(label || '').split(/,\s*/).map((pair) => pair.split(/:\s*/));
  const coverPair = pairs.find(([name]) => /cover\s*type/i.test(name));
  return knownCoverType(coverPair ? coverPair[1] : label);
};

// Parent product id -> [{ type, price, regular, variationId }]: each cover type the product can be
// bought in right now (published, purchasable and in stock), at today's price (the sale price
// during a sale). Two variations of the same type (another attribute): the lower price is kept.
const offersByProduct = (variations) => {
  const byParent = new Map();
  for (const v of variations) {
    const type = coverTypeOfLabel(v.variation);
    if (!type || !v.is_purchasable || !v.is_in_stock) continue;
    const unit = 10 ** (v.prices?.currency_minor_unit ?? 2);
    const price = Number(v.prices?.price) / unit;
    if (!(price > 0)) continue;
    const regular = Number(v.prices?.regular_price) / unit || price;
    const offers = byParent.get(v.parent) || [];
    const same = offers.findIndex((o) => o.type === type);
    if (same === -1) offers.push({ type, price, regular, variationId: v.id });
    else if (price < offers[same].price) offers[same] = { type, price, regular, variationId: v.id };
    byParent.set(v.parent, offers);
  }
  return byParent;
};

// A simple product sells at one price in the cover types its "Cover Type" attribute lists (every
// type when it has no such attribute)
const simpleOffers = (p) => {
  const price = Number(p.price);
  if (!p.purchasable || p.stock_status === 'outofstock' || !(price > 0)) return [];
  const regular = Number(p.regular_price) || price;
  const attribute = p.attributes?.find((a) => /cover\s*type/i.test(a.name));
  const types = attribute ? coverTypes.filter((type) => attribute.options.some((o) => knownCoverType(o) === type)) : coverTypes;
  return types.map((type) => ({ type, price, regular, variationId: null }));
};

// ---------- Catalogue ----------

// REST API product -> the shape the shop uses (see src/store/productsSlice.js)
const toShopProduct = (p, index, ctx) => {
  const title = decodeEntities(p.name);
  const offers = (p.type === 'variable' ? ctx.offers.get(p.id) || [] : p.type === 'simple' ? simpleOffers(p) : [])
    .sort((a, b) => coverTypes.indexOf(a.type) - coverTypes.indexOf(b.type));
  const prices = Object.fromEntries(offers.map((o) => [o.type, o.price]));
  const biggestCut = Math.max(0, ...offers.map((o) => (o.regular > o.price ? 1 - o.price / o.regular : 0)));
  const images = (p.images || []).map((img) => toPhoto(img, title)).filter((img) => img.src);
  const { descriptionHtml, specs } = cleanDescription(p.description, { site: ctx.site, slugs: ctx.slugs });

  // Search words: the smaller collections the design is in, and its tags
  const collections = (p.categories || [])
    .filter((c) => ctx.categoryCounts.get(c.id) <= ctx.total / 2)
    .map((c) => decodeEntities(c.name));
  const tags = [...new Set([...collections, ...(p.tags || []).map((t) => decodeEntities(t.name))])];

  return {
    id: ctx.slugOf(p),
    wcId: p.id,
    title,
    sku: p.sku || null,
    permalink: p.permalink,
    image: images[0]?.thumb || null,
    images,
    shortDescription: textOf(p.short_description) || null,
    descriptionHtml,
    specs,
    tags,
    discount: biggestCut > 0 ? `-${Math.round(biggestCut * 100)}%` : null,
    isTopDrop: Boolean(p.featured),
    // The cover types it can be ordered in now ([] = out of stock), today's price of each, and the
    // WooCommerce variation behind each one
    coverTypes: offers.map((o) => o.type),
    prices,
    priceRange: offers.length ? priceRangeLabel(prices) : Number(p.price) > 0 ? formatRupeesLabel(p.price) : null,
    variationIds: Object.fromEntries(offers.filter((o) => o.variationId).map((o) => [o.type, o.variationId])),
    inStock: offers.length > 0,
    // The store's order: newest first
    sortOrder: index,
  };
};

// Product URLs in this app use the WooCommerce slug
const slugOf = (p) => String(p.slug).replace(/[^a-z0-9-]/gi, '-');

const loadCatalog = async () => {
  const started = Date.now();
  const { rest, store, site } = getClients();
  const [raw, variations] = await Promise.all([
    getAllPages(rest, '/products', { status: 'publish', orderby: 'date', order: 'desc', _fields: PRODUCT_FIELDS }),
    getAllPages(store, '/products', { type: 'variation' }),
  ]);
  try {
    await loadPhotoSizes(raw.flatMap((p) => (p.images || []).map((img) => img.id)));
  } catch (err) {
    console.error(`WooCommerce photo sizes could not be loaded, using the original photos: ${err.message}`);
  }

  const categoryCounts = new Map();
  raw.forEach((p) => (p.categories || []).forEach((c) => categoryCounts.set(c.id, (categoryCounts.get(c.id) || 0) + 1)));
  const ctx = {
    site,
    slugOf,
    slugs: new Set(raw.map(slugOf)),
    offers: offersByProduct(variations),
    categoryCounts,
    total: raw.length,
  };
  const products = raw.filter((p) => p.slug).map((p, index) => toShopProduct(p, index, ctx));
  return { products, bySlug: new Map(products.map((p) => [p.id, p])), loadedAt: Date.now(), loadMs: Date.now() - started };
};

let catalog = null;
let refreshing = null;
let lastFailure = null;

const cacheMs = () => {
  const seconds = Number(process.env.WC_CACHE_SECONDS);
  return (Number.isFinite(seconds) && seconds >= 0 ? seconds : 300) * 1000;
};

const refresh = () => {
  refreshing ||= loadCatalog()
    .then((next) => {
      if (!catalog) console.log(`WooCommerce: ${next.products.length} products loaded in ${next.loadMs} ms`);
      catalog = next;
      lastFailure = null;
      return next;
    })
    .catch((err) => {
      lastFailure = { at: Date.now(), err };
      throw err;
    })
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
};

// { products, bySlug, loadedAt }. Throws only when no copy has ever loaded; after a failed first
// load, requests in the next 30 seconds get the same error instead of each trying again.
export const getCatalog = async () => {
  if (!catalog) {
    if (lastFailure && Date.now() - lastFailure.at < 30000) throw lastFailure.err;
    return refresh();
  }
  if (Date.now() - catalog.loadedAt > cacheMs() && !refreshing) {
    refresh().catch((err) => console.error(`WooCommerce refresh failed, still using the copy from ${new Date(catalog.loadedAt).toLocaleTimeString()}: ${err.message}`));
  }
  return catalog;
};

// One product by its slug, or null
export const findProduct = async (slug) => (await getCatalog()).bySlug.get(String(slug)) || null;

// Loads the catalogue when the server starts, so the first shopper doesn't wait for it
export const warmCatalog = () => {
  getCatalog().catch((err) => console.error(`WooCommerce catalogue could not be loaded: ${err.message}`));
};
