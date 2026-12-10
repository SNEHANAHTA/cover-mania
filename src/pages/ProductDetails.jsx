import { Fragment, useState, useEffect } from 'react';
import { useParams, Link, useNavigate, useSearchParams } from 'react-router-dom';
import { coverTypeList, coverTypeName, coverTypesFor, designCoverTypes, readPhonePicks } from '../utils/shopFilters';
import { useCategories, useOptionsLoaded, usePhones, useStoreSettings } from '../hooks/useStoreOptions';
import { useSelector, useDispatch } from 'react-redux';
import {
  Minus, Plus, Heart, ShoppingBag, Tag, Truck, Clock, RotateCcw, CreditCard, MapPin, ShieldCheck,
} from 'lucide-react';
import { coverTypes } from '../utils/mockData';
import { addToCartAPI, toggleCart } from '../store/cartSlice';
import { toggleWishlistAPI } from '../store/wishlistSlice';
import ProductGallery from '../components/product-details/ProductGallery';
import ProductShowcase from '../components/product-details/ProductShowcase';
import ProductTabs from '../components/product-details/ProductTabs';
import ProductCard from '../components/ProductCard';
import { PaymentMarks, TataNeuLogo, SuperMoneyLogo, AxisLogo } from '../components/product-details/PdpIcons';
import ShareMenu from '../components/product-details/ShareMenu';
import { galleryImages } from '../utils/productImages';
import './ProductDetails.css';

const RECENT_KEY = 'cm_recently_viewed';
const RECENT_MAX = 8;

const readRecent = () => {
  try {
    const ids = JSON.parse(localStorage.getItem(RECENT_KEY));
    return Array.isArray(ids) ? ids : [];
  } catch {
    return [];
  }
};

const rememberViewed = (productId) => {
  const ids = [productId, ...readRecent().filter((x) => x !== productId)].slice(0, RECENT_MAX);
  try { localStorage.setItem(RECENT_KEY, JSON.stringify(ids)); } catch { /* storage unavailable */ }
};

// Same widget as the store theme: a number between 1 and 40 that refreshes every 10s
const rollViewers = () => Math.floor(Math.random() * 40) + 1;

const useViewerCount = () => {
  const [count, setCount] = useState(rollViewers);
  useEffect(() => {
    const t = setInterval(() => setCount(rollViewers()), 10000);
    return () => clearInterval(t);
  }, []);
  return count;
};

const confidenceIcon = { size: 26, strokeWidth: 1.9 };
const confidence = (freeShippingOver) => [
  { icon: <Truck {...confidenceIcon} className="is-teal" />, name: <><em>Free</em> Shipping</>, note: `Over ₹${freeShippingOver}` },
  { icon: <CreditCard {...confidenceIcon} className="is-pink" />, name: <><em>Secure</em> Payments</>, note: '100% safe' },
  { icon: <MapPin {...confidenceIcon} className="is-teal" />, name: <><em>Live</em> Tracking</>, note: 'Track anytime' },
  { icon: <ShieldCheck {...confidenceIcon} className="is-pink" />, name: <><em>Premium</em> Quality</>, note: 'Stylish & durable' },
];

const PageSpinner = () => (
  <div className="d-flex justify-content-center align-items-center" style={{ height: '60vh' }}>
    <div className="spinner-border" role="status"><span className="visually-hidden">Loading...</span></div>
  </div>
);

// Keyed by the route id so selections, quantity and gallery state reset when moving between products.
// Waits for the admin's phone list, so the phone picked in the Shop (?brand=&model=&type=) is checked against it.
const ProductDetails = () => {
  const { id } = useParams();
  const optionsLoaded = useOptionsLoaded();
  if (!optionsLoaded) return <PageSpinner />;
  return <ProductDetailsView key={id} id={id} />;
};

const ProductDetailsView = ({ id }) => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const products = useSelector((state) => state.products.items);
  const product = products.find((p) => p.id === id) || products[0];
  const productId = product?.id;
  const wishlisted = useSelector((state) => state.wishlist.items.some((item) => item.id === productId));

  const phones = usePhones();
  const categories = useCategories();
  const { coverPrices, freeShippingOver } = useStoreSettings();

  // Coming from the Shop with a phone/cover picked (?brand=Apple&model=iPhone 15&type=glass)? Start with those selected.
  const [searchParams] = useSearchParams();
  const [initialPicks] = useState(() => {
    const picks = readPhonePicks(searchParams, phones);
    // A model made in just one cover type gets it picked
    const types = coverTypesFor(phones, picks.brand, picks.model);
    return picks.model && types.length === 1 ? { ...picks, coverType: types[0] } : picks;
  });
  const [selectedBrand, setSelectedBrand] = useState(initialPicks.brand);
  const [selectedModel, setSelectedModel] = useState(initialPicks.model);
  const [selectedCoverType, setSelectedCoverType] = useState(initialPicks.coverType);
  const [quantity, setQuantity] = useState(1);
  const [showErrors, setShowErrors] = useState(false);
  // The server's reason when it won't add the line (e.g. a model that was just paused)
  const [cartError, setCartError] = useState('');
  // Read once on mount, before this visit is recorded, so the current product isn't listed
  const [recentIds] = useState(readRecent);
  const viewers = useViewerCount();

  useEffect(() => {
    if (productId) rememberViewed(productId);
  }, [productId]);

  if (!product) return <PageSpinner />;

  const images = galleryImages(product);
  const availableModels = selectedBrand ? phones.byBrand[selectedBrand] || [] : [];
  // The types this design comes in (its categories can limit them, e.g. Transparent = Soft only)…
  const designTypes = designCoverTypes(product);
  const designLimited = designTypes.length < coverTypes.length;
  // …and of those, the ones the phone can be made in
  const typesFor = (model) => coverTypesFor(phones, selectedBrand, model).filter((t) => designTypes.includes(t));
  const availableTypes = typesFor(selectedModel);
  // With only one possible type it's picked for the shopper; a pick that isn't possible is dropped
  const coverType = availableTypes.length === 1 ? availableTypes[0] : availableTypes.includes(selectedCoverType) ? selectedCoverType : '';
  // This design's price for each cover type (its own prices, or the store's)
  const priceOf = (type) => product.prices?.[type] ?? coverPrices[type];
  const unitPrice = coverType ? priceOf(coverType) : undefined;
  const ready = Boolean(coverType && selectedBrand && selectedModel);
  const missing = showErrors ? { cover: !coverType, brand: !selectedBrand, model: !selectedModel } : {};
  const productCategories = categories.filter((c) => product.categoryIds?.includes(c.id));

  const chooseBrand = (brand) => {
    setSelectedBrand(brand);
    setSelectedModel('');
  };

  // Keeps the cover type only if the new model can be made in it; picks the type when there's just one
  const chooseModel = (model) => {
    setSelectedModel(model);
    const types = typesFor(model);
    if (model && types.length === 1) setSelectedCoverType(types[0]);
    else if (!types.includes(selectedCoverType)) setSelectedCoverType('');
  };
  // Clean link to the design (without the shopper's ?brand=&model= picks from the Shop)
  const shareUrl = typeof window !== 'undefined' ? `${window.location.origin}/product/${product.id}` : '';

  const relatedProducts = products.filter((p) => p.id !== product.id).slice(0, 4);
  const recentProducts = recentIds
    .filter((rid) => rid !== product.id)
    .map((rid) => products.find((p) => p.id === rid))
    .filter(Boolean)
    .slice(0, 4);

  // Resolves to true once the line is in the cart
  const addToCart = async () => {
    if (!ready) {
      setShowErrors(true);
      return false;
    }
    setCartError('');
    const result = await dispatch(addToCartAPI({
      ...product,
      product_id: product.id,
      quantity,
      brand: selectedBrand,
      model: selectedModel,
      coverType,
      priceRange: `₹${unitPrice.toFixed(2)}`,
    }));
    if (addToCartAPI.rejected.match(result)) {
      setCartError(result.payload || 'Could not add this to your cart. Please try again.');
      dispatch(toggleCart(false));
      return false;
    }
    return true;
  };

  const buyNow = async () => {
    if (!(await addToCart())) return;
    dispatch(toggleCart(false));
    navigate('/checkout');
  };

  return (
    <div className="pdp">
      {/* ---------- Gallery + buy box ---------- */}
      <div className="pdp-top pdp-container">
        <div className="pdp-top-grid">
          <ProductGallery key={product.id} images={images} title={product.title} badge={product.discount} />

          <div className="pdp-info">
            <h1 className="pdp-title">{product.title}</h1>
            <div className="pdp-price-row">
              <p className="pdp-price">
                {unitPrice !== undefined ? `₹${unitPrice.toFixed(2)}` : (product.priceRange || '').replace(' - ', ' – ')}
              </p>
              {unitPrice !== undefined && <span className="pdp-price-note">for {coverType}</span>}
            </div>

            <div className="pdp-viewing">
              <span className="pdp-viewing-dot" aria-hidden="true" />
              {viewers} people are viewing this right now
            </div>

            <p className="pdp-short-desc">
              {product.shortDescription ||
                `Give your phone a fresh, stylish look with the ${product.title}. Printed with sharp, long-lasting colours and made to fit your exact phone model.`}
            </p>

            <hr className="pdp-divider" />

            <div className="pdp-option pdp-select-grid">
              <div className={missing.brand ? 'is-invalid' : ''}>
                <label className="pdp-label" htmlFor="pdp-brand">Phone brand</label>
                <select
                  id="pdp-brand"
                  className="pdp-select"
                  value={selectedBrand}
                  onChange={(e) => chooseBrand(e.target.value)}
                >
                  <option value="">Choose brand</option>
                  {phones.brands.map((brand) => <option key={brand} value={brand}>{brand}</option>)}
                </select>
              </div>
              <div className={missing.model ? 'is-invalid' : ''}>
                <label className="pdp-label" htmlFor="pdp-model">Phone model</label>
                <select
                  id="pdp-model"
                  className="pdp-select"
                  value={selectedModel}
                  onChange={(e) => chooseModel(e.target.value)}
                  disabled={!selectedBrand}
                >
                  <option value="">{selectedBrand ? 'Choose model' : 'Pick a brand first'}</option>
                  {availableModels.map((model) => {
                    const paused = model.available === false;
                    // e.g. a phone made only in Glass/Hard can't take a Soft-only design
                    const unsuited = !paused && typesFor(model.name).length === 0;
                    return (
                      <option key={model.id} value={model.name} disabled={paused || unsuited}>
                        {model.name}{paused ? ' (temporarily unavailable)' : unsuited ? ' (not made in this design)' : ''}
                      </option>
                    );
                  })}
                </select>
              </div>
            </div>

            <div className="pdp-option">
              <div className="pdp-label" id="pdp-cover-label">
                Cover type
                {coverType && <span>{coverType}</span>}
              </div>
              <div className={`pdp-cover-grid${missing.cover ? ' is-invalid' : ''}`} role="radiogroup" aria-labelledby="pdp-cover-label">
                {coverTypes.map((type) => {
                  const available = availableTypes.includes(type);
                  return (
                    <button
                      key={type}
                      type="button"
                      role="radio"
                      aria-checked={coverType === type}
                      disabled={!available}
                      className={`pdp-cover-btn${coverType === type ? ' is-active' : ''}`}
                      onClick={() => setSelectedCoverType(type)}
                    >
                      {coverTypeName(type)}
                      <small>{available ? `₹${priceOf(type)}` : 'Unavailable'}</small>
                    </button>
                  );
                })}
              </div>
              {designLimited ? (
                <p className="pdp-cover-note">
                  {designTypes.length ? `This design comes as a ${coverTypeList(designTypes)} cover only.` : "This design can't be ordered right now."}
                </p>
              ) : selectedModel && availableTypes.length < coverTypes.length && (
                <p className="pdp-cover-note">Covers for the {selectedModel} come in {coverTypeList(availableTypes)} only.</p>
              )}
            </div>

            {showErrors && !ready && (
              <p className="pdp-error" role="alert">Please choose your phone brand, phone model and cover type.</p>
            )}
            {cartError && <p className="pdp-error" role="alert">{cartError}</p>}

            <div className="pdp-actions">
              <div className="pdp-qty">
                <button type="button" onClick={() => setQuantity((q) => Math.max(1, q - 1))} disabled={quantity <= 1} aria-label="Decrease quantity">
                  <Minus size={16} strokeWidth={2.5} />
                </button>
                <input
                  type="number"
                  min="1"
                  value={quantity}
                  onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value, 10) || 1))}
                  aria-label="Product quantity"
                />
                <button type="button" onClick={() => setQuantity((q) => q + 1)} aria-label="Increase quantity">
                  <Plus size={16} strokeWidth={2.5} />
                </button>
              </div>

              <button type="button" className="pdp-add-to-cart" onClick={addToCart}>
                <ShoppingBag size={18} strokeWidth={2.25} /> Add to cart
              </button>

              <button
                type="button"
                className={`pdp-wishlist${wishlisted ? ' is-active' : ''}`}
                onClick={() => dispatch(toggleWishlistAPI(product))}
                aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
                aria-pressed={wishlisted}
                title={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
              >
                <Heart size={22} strokeWidth={2.25} fill={wishlisted ? 'currentColor' : 'none'} />
              </button>
            </div>

            <button type="button" className="pdp-buy-now" onClick={buyNow}>Buy it now</button>

            <div className="pdp-trust">
              <ul className="pdp-trust-list">
                <li><Truck size={20} strokeWidth={2} /> Free shipping on all orders over ₹{freeShippingOver}</li>
                <li><Clock size={20} strokeWidth={2} /> Delivers in 3–7 working days</li>
                <li>
                  <RotateCcw size={20} strokeWidth={2} />
                  <span><Link to="/refund">Returns &amp; Refunds</Link> · <Link to="/shipping">Shipping Policy</Link></span>
                </li>
              </ul>
              <div className="pdp-trust-pay">
                <PaymentMarks />
                <div className="pdp-trust-pay-title">Guaranteed safe checkout</div>
              </div>
            </div>

            <div className="pdp-offers">
              <h3 className="pdp-offers-title"><Tag size={16} strokeWidth={2.5} /> Available offers</h3>
              <ul>
                <li><TataNeuLogo /><span><strong>Tata Neu UPI:</strong> Upto 5% NeuCoins on payments.</span></li>
                <li><SuperMoneyLogo /><span><strong>super.money UPI:</strong> Get upto 5% cashback on checkout.</span></li>
                <li><AxisLogo /><span><strong>Airtel Axis Bank:</strong> Unlimited 1% cashback on Credit Card.</span></li>
              </ul>
            </div>

            <div className="pdp-confidence" aria-label="Shop with 100% confidence">
              {confidence(freeShippingOver).map(({ icon, name, note }, i) => (
                <div className="pdp-confidence-item" key={i}>
                  {icon}
                  <div className="pdp-confidence-name">{name}</div>
                  <div className="pdp-confidence-note">{note}</div>
                </div>
              ))}
            </div>

            <div className="pdp-meta">
              <div className="pdp-meta-info">
                {product.sku && <span>SKU: {product.sku}</span>}
                {productCategories.length > 0 && (
                  <span>
                    {productCategories.length > 1 ? 'Categories' : 'Category'}:{' '}
                    {productCategories.map((c, i) => (
                      <Fragment key={c.id}>
                        {i > 0 && ', '}
                        <Link to={`/shop?style=${c.slug}`}>{c.name}</Link>
                      </Fragment>
                    ))}
                  </span>
                )}
              </div>
              <ShareMenu url={shareUrl} title={product.title} />
            </div>
          </div>
        </div>
      </div>

      <ProductShowcase />

      <ProductTabs product={product} />

      {relatedProducts.length > 0 && (
        <section className="pdp-section">
          <div className="pdp-container">
            <div className="pdp-section-head">
              <h2 className="pdp-section-title"><span>Related Products</span></h2>
              <Link to="/shop" className="pdp-section-link">View all</Link>
            </div>
            <div className="pdp-grid">
              {relatedProducts.map((p) => <ProductCard key={p.id} product={p} />)}
            </div>
          </div>
        </section>
      )}

      {recentProducts.length > 0 && (
        <section className="pdp-section">
          <div className="pdp-container">
            <div className="pdp-section-head">
              <h2 className="pdp-section-title"><span>Recently Viewed</span></h2>
            </div>
            <div className="pdp-grid">
              {recentProducts.map((p) => <ProductCard key={p.id} product={p} />)}
            </div>
          </div>
        </section>
      )}
    </div>
  );
};

export default ProductDetails;
