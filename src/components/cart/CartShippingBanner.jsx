import { PartyPopper, Truck } from 'lucide-react';
import FreeShippingProgress from './FreeShippingProgress';
import { formatPrice } from '../../utils/format';

// "Add ₹X more for FREE shipping" (or "unlocked") with the progress bar
export default function CartShippingBanner({ free, remaining, progress }) {
  return (
    <div className={`cart-ship${free ? ' is-unlocked' : ''}`}>
      <p className="cart-ship-text">
        {free ? (
          <><PartyPopper size={18} /> <span>You&apos;ve unlocked <strong>FREE shipping!</strong></span></>
        ) : (
          <><Truck size={18} /> <span>Add <strong>{formatPrice(remaining)}</strong> more for <strong>FREE shipping</strong></span></>
        )}
      </p>
      <FreeShippingProgress percent={progress} complete={free} />
    </div>
  );
}
