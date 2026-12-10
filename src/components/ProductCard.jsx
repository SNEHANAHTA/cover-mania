import { memo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge, Button } from 'react-bootstrap';
import { ArrowRight, Heart, Sparkles } from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { toggleWishlistAPI } from '../store/wishlistSlice';
import { discountLabel, priceParts } from '../utils/format';
import ProductImage from './ProductImage';
import './ProductCard.css';

// Product tile for Home, Shop, Search and the product page rows.
//   linkQuery: optional query string for the product link (e.g. the shopper's phone from the Shop filters)
//   price:     optional price label that replaces the product's price range
// Memoised: filter changes on the Shop re-render the grid, but unchanged cards are skipped.
function ProductCard({ product, linkQuery = '', price }) {
  const dispatch = useDispatch();
  const wishlisted = useSelector((state) => state.wishlist.items.some((item) => item.id === product.id));
  // Remember which src failed, so a new image for the same product gets a fresh try
  const [failedSrc, setFailedSrc] = useState(null);
  // The second photo (shown on hover) only loads once the mouse first reaches the card
  const [altWanted, setAltWanted] = useState(false);
  const [altReady, setAltReady] = useState(false);

  const href = `/product/${product.id}${linkQuery ? `?${linkQuery}` : ''}`;
  const showImage = Boolean(product.image) && failedSrc !== product.image;
  const second = product.images?.[1];
  const altSrc = showImage ? (second?.thumb || second?.src || '') : '';
  const [from, to] = priceParts(price || product.priceRange);

  return (
    <article
      className={`pc${altReady ? ' has-alt' : ''}`}
      onMouseEnter={altSrc && !altWanted ? () => setAltWanted(true) : undefined}
    >
      <div className="pc-media">
        {showImage ? (
          <>
            <ProductImage
              src={product.image}
              size="card"
              className="pc-img pc-img-main"
              loading="lazy"
              decoding="async"
              onError={() => setFailedSrc(product.image)}
            />
            {altWanted && (
              <ProductImage src={altSrc} size="card" className="pc-img pc-img-alt" decoding="async" onLoad={() => setAltReady(true)} />
            )}
          </>
        ) : (
          <div className="pc-fallback">{product.title}</div>
        )}

        {product.discount && <Badge pill bg="pink" className="pc-badge">{discountLabel(product.discount)}</Badge>}
        {product.isTopDrop && (
          <Badge bg="white" text="dark" className="pc-tag">
            <Sparkles size={12} strokeWidth={2.4} /> Top drop
          </Badge>
        )}
        <span className="pc-quick d-flex align-items-center justify-content-center gap-2" aria-hidden="true">
          {linkQuery ? 'View design' : 'Choose your phone'} <ArrowRight size={16} strokeWidth={2.4} />
        </span>
      </div>

      <Button
        variant="light"
        className={`pc-wish rounded-circle${wishlisted ? ' is-active' : ''}`}
        onClick={() => dispatch(toggleWishlistAPI(product))}
        title={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
        aria-label={`${wishlisted ? 'Remove' : 'Add'} ${product.title} ${wishlisted ? 'from' : 'to'} wishlist`}
        aria-pressed={wishlisted}
      >
        <Heart size={18} strokeWidth={2.2} fill={wishlisted ? 'currentColor' : 'none'} />
      </Button>

      <div className="pt-2 pt-sm-3 px-1">
        <h3 className="pc-title fw-semibold mb-0">
          <Link to={href} className="pc-link text-reset text-decoration-none">{product.title}</Link>
        </h3>
        {from && (
          <div className="pc-price fw-bold mt-1">
            {from}
            {to && <><span className="pc-price-sep fw-medium">–</span>{to}</>}
          </div>
        )}
      </div>
    </article>
  );
}

export default memo(ProductCard);
