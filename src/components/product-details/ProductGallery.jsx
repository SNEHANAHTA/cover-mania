import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import ProductImage from '../ProductImage';

// Main image with prev/next arrows and a thumbnail strip.
// images: [{ src, thumb?, alt? }] (see utils/productImages.js)
// Render with key={product.id} so the active image resets when the product changes.
const ProductGallery = ({ images, title, badge }) => {
  const [active, setActive] = useState(0);
  const thumbsRef = useRef(null);
  const count = images.length;
  const current = images[active];

  // Keep the active thumbnail in view when the strip scrolls
  useEffect(() => {
    const strip = thumbsRef.current;
    const thumb = strip?.children[active];
    if (!thumb) return;
    const left = thumb.offsetLeft - strip.offsetLeft;
    if (left < strip.scrollLeft || left + thumb.offsetWidth > strip.scrollLeft + strip.clientWidth) {
      strip.scrollTo({ left, behavior: 'smooth' });
    }
  }, [active]);

  const go = (step) => setActive((i) => (i + step + count) % count);

  return (
    <div className="pdp-gallery">
      <div className="pdp-gallery-main">
        {badge && <span className="pdp-gallery-badge">{badge}</span>}
        {current ? (
          <ProductImage src={current.src} alt={current.alt || title} />
        ) : (
          <div className="pdp-gallery-empty">{title}</div>
        )}
        {count > 1 && (
          <>
            <button type="button" className="pdp-gallery-arrow is-prev" onClick={() => go(-1)} aria-label="Previous image">
              <ChevronLeft size={20} strokeWidth={2.5} />
            </button>
            <button type="button" className="pdp-gallery-arrow is-next" onClick={() => go(1)} aria-label="Next image">
              <ChevronRight size={20} strokeWidth={2.5} />
            </button>
          </>
        )}
      </div>

      {count > 1 && (
        <div className="pdp-thumbs" ref={thumbsRef}>
          {images.map((img, i) => (
            <button
              type="button"
              key={`${img.src}-${i}`}
              className={`pdp-thumb${i === active ? ' is-active' : ''}`}
              onClick={() => setActive(i)}
              aria-label={`Show image ${i + 1}`}
            >
              <ProductImage src={img.thumb || img.src} size="thumb" loading="lazy" decoding="async" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default ProductGallery;
