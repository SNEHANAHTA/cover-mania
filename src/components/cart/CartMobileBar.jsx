import { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { formatPrice } from '../../utils/format';

// Phones/tablets: total + checkout always within reach (CSS hides it on desktop).
// It slides away while the summary's own checkout button (watchRef) is on screen.
// The visibility state lives here, so scrolling only re-renders this bar.
export default function CartMobileBar({ total, checkoutLabel, onCheckout, watchRef }) {
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    const el = watchRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return undefined;
    const io = new IntersectionObserver(([entry]) => setHidden(entry.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, [watchRef]);

  return (
    <div className={`cart-mobilebar${hidden ? ' is-hidden' : ''}`} aria-hidden={hidden}>
      <div>
        <small>Total</small>
        <strong>{formatPrice(total)}</strong>
      </div>
      <button type="button" className="cart-checkout" onClick={onCheckout} tabIndex={hidden ? -1 : 0}>
        {checkoutLabel} <ArrowRight size={17} />
      </button>
    </div>
  );
}
