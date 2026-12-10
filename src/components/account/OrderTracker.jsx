import { CheckCircle2 } from 'lucide-react';

const TRACK_STEPS = ['Processing', 'Shipped', 'Out for Delivery', 'Delivered'];

// Progress line for an order; every step up to the current status is ticked
export default function OrderTracker({ status }) {
  const currentIndex = TRACK_STEPS.indexOf(status);
  return (
    <div className="order-tracker">
      {TRACK_STEPS.map((step, i) => {
        const done = i <= currentIndex;
        return (
          <div key={step} className={`order-tracker-step${done ? ' completed' : ''}`}>
            <div className="order-tracker-line" />
            <div className="order-tracker-dot">
              {done && <CheckCircle2 size={14} color="black" />}
            </div>
            <div className="order-tracker-label">{step}</div>
          </div>
        );
      })}
    </div>
  );
}
