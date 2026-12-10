import { Truck } from 'lucide-react';

// Striped bar with a truck riding along it; `percent` is 0-100 of the way to free shipping.
// Same markup as the bar in the header's cart drawer, which shares the global .free-shipping-progress styles.
export default function FreeShippingProgress({ percent, complete }) {
  return (
    <div className="free-shipping-progress">
      <div className="free-shipping-progress-track">
        <div
          className={`free-shipping-progress-fill${complete ? ' is-complete' : ''}`}
          style={{ width: `${percent}%` }}
        />
      </div>
      {/* clamp keeps the 30px truck inside the bar at 0% and 100% */}
      <div className="free-shipping-progress-truck" style={{ left: `clamp(15px, ${percent}%, calc(100% - 15px))` }}>
        <Truck size={15} />
      </div>
    </div>
  );
}
