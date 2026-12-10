import { useRef, useState, useEffect, useCallback } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import ProductCard from './ProductCard';

const ProductSlider = ({ products }) => {
  const trackRef = useRef(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);

  const updateArrows = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    setCanPrev(el.scrollLeft > 4);
    setCanNext(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    updateArrows();
    window.addEventListener('resize', updateArrows);
    return () => window.removeEventListener('resize', updateArrows);
  }, [products, updateArrows]);

  const scrollByPage = (dir) => {
    const el = trackRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * el.clientWidth * 0.85, behavior: 'smooth' });
  };

  if (!products.length) return null;

  return (
    <div className="product-slider">
      <button
        type="button"
        className="slider-arrow slider-arrow-prev"
        onClick={() => scrollByPage(-1)}
        disabled={!canPrev}
        aria-label="Previous products"
      >
        <ChevronLeft size="60%" />
      </button>

      <div className="product-slider-track" ref={trackRef} onScroll={updateArrows} data-reveal-stagger data-reveal-delay="100">
        {products.map((product) => (
          <div className="product-slider-item" key={product.id}>
            <ProductCard product={product} />
          </div>
        ))}
      </div>

      <button
        type="button"
        className="slider-arrow slider-arrow-next"
        onClick={() => scrollByPage(1)}
        disabled={!canNext}
        aria-label="Next products"
      >
        <ChevronRight size="60%" />
      </button>
    </div>
  );
};

export default ProductSlider;
