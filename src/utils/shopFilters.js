import { coverTypes } from './mockData';
import { discountPercent, startingPrice } from './format';

// Every design is printed to order for every phone the admin lists, in the cover types that phone
// can be made in. `phones` is the list from usePhones() ({ brands, byBrand, count }) and `categories`
// comes from useCategories(). These helpers turn the Shop's URL params
// (?brand=Apple&model=iPhone 15&type=glass&style=anime&sale=30) into valid values, filter and sort
// the catalogue, and build query strings for product links.

const norm = (value) => String(value ?? '').trim().toLowerCase();

export const findBrand = (phones, value) => phones.brands.find((brand) => norm(brand) === norm(value)) || '';

// Paused models (available: false) can't be picked, so they're never found
export const findModel = (phones, brand, value) =>
  (phones.byBrand[brand] || []).find((model) => model.available !== false && norm(model.name) === norm(value))?.name || '';

// The cover types a model can be made in. Every type while no model is chosen.
export const coverTypesFor = (phones, brand, model) => {
  if (!model) return coverTypes;
  return (phones.byBrand[brand] || []).find((m) => m.name === model)?.coverTypes || [];
};

// "Glass Cover" -> "glass"
export const coverTypeSlug = (type) => norm(type).split(' ')[0];

// "Glass Cover" -> "Glass"
export const coverTypeName = (type) => String(type).replace(/ Cover$/, '');

export const findCoverType = (value) =>
  coverTypes.find((type) => coverTypeSlug(type) === norm(value) || norm(type) === norm(value)) || '';

// ['Glass Cover', 'Soft Cover'] -> "Glass and Soft"
// The cover types a design can be made in. Its categories can limit them (e.g. Transparent = Soft only);
// the server works this out, and an older answer without the field means every type.
export const designCoverTypes = (product) => product?.coverTypes || coverTypes;

export const coverTypeList = (types) => {
  const names = types.map(coverTypeName);
  return names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names.join('');
};

// ?brand=&model=&type= -> the phone and cover type picked. Unknown values are ignored, and so is
// a cover type the chosen model can't be made in.
export const readPhonePicks = (params, phones) => {
  const brand = findBrand(phones, params.get('brand'));
  const model = findModel(phones, brand, params.get('model'));
  const type = findCoverType(params.get('type'));
  return { brand, model, coverType: type && coverTypesFor(phones, brand, model).includes(type) ? type : '' };
};

// "Apple" + "iPhone 15" -> "Apple iPhone 15", "OnePlus" + "OnePlus 12" -> "OnePlus 12"
export const phoneLabel = (brand, model) => {
  if (!model) return brand;
  return norm(model).startsWith(norm(brand)) ? model : `${brand} ${model}`;
};

export const productLinkQuery = ({ brand, model, coverType }) => {
  const query = new URLSearchParams();
  if (brand) query.set('brand', brand);
  if (model) query.set('model', model);
  if (coverType) query.set('type', coverTypeSlug(coverType));
  return query.toString();
};

// How a brand is shown to shoppers: "Apple" -> "iPhone"
const BRAND_NAMES = { Apple: 'iPhone', Google: 'Google Pixel' };
export const brandDisplayName = (brand) => BRAND_NAMES[brand] || brand;

// ---------- Category ----------

// The Shop's category filter keeps its original URL param: ?style=spider-man
export const findCategory = (categories, value) => categories.find((c) => c.slug === norm(value)) || null;

const inCategory = (category) => (product) => (product.categoryIds || []).includes(category.id);

// ---------- Offers & sorting ----------

// ?sale=1 (any discount, the original link format), ?sale=30, ?sale=40
export const OFFERS = [
  { value: '1', label: 'On sale', min: 1 },
  { value: '30', label: '30% off or more', min: 30 },
  { value: '40', label: '40% off or more', min: 40 },
];

export const SORT_OPTIONS = [
  { value: 'featured', label: 'Featured' },
  { value: 'discount', label: 'Biggest discount' },
  { value: 'price-asc', label: 'Price: low to high' },
  { value: 'price-desc', label: 'Price: high to low' },
  { value: 'name', label: 'Name: A to Z' },
];

const SORTERS = {
  // Top drops first; otherwise the store's own order (Array.prototype.sort is stable)
  featured: (a, b) => Number(Boolean(b.isTopDrop)) - Number(Boolean(a.isTopDrop)),
  discount: (a, b) => discountPercent(b) - discountPercent(a),
  'price-asc': (a, b) => startingPrice(a) - startingPrice(b),
  'price-desc': (a, b) => startingPrice(b) - startingPrice(a),
  name: (a, b) => a.title.localeCompare(b.title),
};

// ---------- Filter groups ----------

// Title and the URL params each group owns (clearing a group clears its params)
export const FILTER_GROUPS = {
  phone: { title: 'Your phone', params: { brand: '', model: '' } },
  type: { title: 'Cover type', params: { type: '' } },
  style: { title: 'Category', params: { style: '' } },
  offers: { title: 'Offers', params: { sale: '' } },
};

export const CLEAR_ALL_PARAMS = Object.assign({}, ...Object.values(FILTER_GROUPS).map((group) => group.params));

// URLSearchParams -> validated filter values (anything unknown is ignored)
export const readShopFilters = (params, phones, categories) => {
  const sort = params.get('sort');
  return {
    ...readPhonePicks(params, phones),
    style: findCategory(categories, params.get('style')),
    offer: OFFERS.find((o) => o.value === params.get('sale')) || null,
    sort: SORTERS[sort] ? sort : 'featured',
  };
};

// A chosen cover type, or a phone made only in some types, hides the designs that can't be made that way
// (a Soft-only Transparent design isn't listed under Glass). Category and offers narrow the list too;
// each group's counts take the other group's choice into account.
export const applyShopFilters = (products, { brand, model, coverType, style, offer, sort }, categories, phones) => {
  const wanted = coverType ? [coverType] : coverTypesFor(phones, brand, model);
  const makeable = wanted.length === coverTypes.length
    ? products
    : products.filter((p) => designCoverTypes(p).some((t) => wanted.includes(t)));
  const isOnOffer = (min) => (p) => discountPercent(p) >= min;
  const byStyle = style ? makeable.filter(inCategory(style)) : makeable;
  const byOffer = offer ? makeable.filter(isOnOffer(offer.min)) : makeable;
  const items = (offer ? byStyle.filter(isOnOffer(offer.min)) : [...byStyle]).sort(SORTERS[sort]);

  return {
    items,
    styleCounts: Object.fromEntries(categories.map((c) => [c.slug, byOffer.filter(inCategory(c)).length])),
    offerCounts: Object.fromEntries(OFFERS.map((o) => [o.value, byStyle.filter(isOnOffer(o.min)).length])),
  };
};
