import { useCallback, useState } from 'react';
import { Breadcrumb, Col, Container, Row, Stack } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Check, RotateCcw, SearchX, SlidersHorizontal } from 'lucide-react';
import ProductCard from '../components/ProductCard';
import FilterPanel from '../components/shop/FilterPanel';
import FilterSheet from '../components/shop/FilterSheet';
import MobileFilterBar from '../components/shop/MobileFilterBar';
import ShopToolbar, { ClearButton } from '../components/shop/ShopToolbar';
import { ShopMessage, ShopSkeletonGrid } from '../components/shop/ShopStates';
import useShopFilters from '../hooks/useShopFilters';
import { useOptionsLoaded, useStoreSettings } from '../hooks/useStoreOptions';
import { fetchProducts } from '../store/productsSlice';
import { formatRupees, pluralize } from '../utils/format';
import './Shop.css';

const Shop = () => {
  const dispatch = useDispatch();
  const { items: products, loaded, error } = useSelector((state) => state.products);
  const optionsLoaded = useOptionsLoaded();
  const { coverPrices } = useStoreSettings();
  const shop = useShopFilters(products);
  const { brand, model, phone, coverType, typeName, style, active, clear, items, linkQuery } = shop;

  // Phone sheet. The view is kept after closing so the sheet doesn't go blank while it slides away.
  const [sheet, setSheet] = useState({ show: false, view: 'all' });
  const openSheet = useCallback((view) => setSheet({ show: true, view }), []);
  const closeSheet = useCallback(() => setSheet((s) => ({ ...s, show: false })), []);

  // Also wait for the phone and category lists, so URL filters don't flash unapplied
  const loading = (!loaded && !error) || !optionsLoaded;
  // With a cover type picked, each card shows that type's price for its design
  const cardPrice = (product) => (coverType ? formatRupees(product.prices?.[coverType] ?? coverPrices[coverType]) : undefined);
  const heading = style ? `${style.name} Phone Covers` : coverType ? `${typeName} Phone Covers` : 'All Phone Covers';

  let results;
  if (loading) {
    results = <ShopSkeletonGrid />;
  } else if (error && !products.length) {
    results = (
      <ShopMessage
        role="alert"
        icon={<RotateCcw size={22} strokeWidth={2.2} />}
        title="We couldn't load the designs"
        text="Check your connection and try again."
        actionLabel="Try again"
        onAction={() => dispatch(fetchProducts())}
      />
    );
  } else if (!items.length) {
    results = (
      <ShopMessage
        icon={<SearchX size={22} strokeWidth={2.2} />}
        title={products.length ? 'Nothing matches these filters' : 'No designs yet'}
        text={products.length ? 'Try removing a filter to see more designs.' : 'New drops are on the way. Check back soon.'}
        actionLabel={products.length ? 'Clear filters' : undefined}
        onAction={() => clear()}
      />
    );
  } else {
    results = (
      <Row xs={2} md={3} xxl={4} className="gx-2 gy-4 gx-md-3" data-reveal-stagger>
        {items.map((product) => (
          <Col key={product.id}>
            <ProductCard product={product} linkQuery={linkQuery} price={cardPrice(product)} />
          </Col>
        ))}
      </Row>
    );
  }

  return (
    <div className="shop-page">
      <Container>
        <Breadcrumb className="shop-crumbs">
          <Breadcrumb.Item linkAs={Link} linkProps={{ to: '/' }}>Home</Breadcrumb.Item>
          {style ? (
            <>
              <Breadcrumb.Item linkAs={Link} linkProps={{ to: '/shop' }}>Shop</Breadcrumb.Item>
              <Breadcrumb.Item active>{style.name}</Breadcrumb.Item>
            </>
          ) : (
            <Breadcrumb.Item active>Shop</Breadcrumb.Item>
          )}
        </Breadcrumb>

        <div className="d-flex flex-wrap align-items-baseline column-gap-3 row-gap-1">
          <h1 className="shop-heading mb-0">{heading}</h1>
          {!loading && !error && <span className="text-body-secondary" aria-live="polite">{pluralize(items.length, 'design')}</span>}
        </div>

        {brand && (
          <Stack direction="horizontal" gap={2} className="small text-body-secondary mt-2">
            <span className="shop-fit-icon d-grid rounded-circle bg-teal text-ink"><Check size={12} strokeWidth={3.5} /></span>
            <span>
              Every design here is made to fit your <strong className="text-ink fw-semibold">{phone}</strong>
              {model ? ', and it’s pre-selected when you open one.' : '. Pick your model to have it pre-selected.'}
            </span>
          </Stack>
        )}

        <Row className="mt-3 mt-lg-4 gx-lg-4 gx-xxl-5">
          {/* Desktop sidebar */}
          <Col lg={3} className="d-none d-lg-block">
            <aside className="shop-side" aria-label="Filters">
              <div className="shop-side-head d-flex align-items-center justify-content-between">
                <h2 className="shop-side-title d-flex align-items-center gap-2 fw-bold text-uppercase mb-0">
                  <SlidersHorizontal size={15} strokeWidth={2.2} /> Filters
                </h2>
                {active.length > 0 && <ClearButton onClick={() => clear()} />}
              </div>
              <FilterPanel shop={shop} collapsible />
            </aside>
          </Col>

          <Col lg={9}>
            <MobileFilterBar shop={shop} onOpen={openSheet} />
            <ShopToolbar shop={shop} loading={loading} />
            {results}
          </Col>
        </Row>
      </Container>

      <FilterSheet view={sheet.view} show={sheet.show} onHide={closeSheet} shop={shop} />
    </div>
  );
};

export default Shop;
