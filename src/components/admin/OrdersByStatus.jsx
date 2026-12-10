import StatusBadge from './StatusBadge';
import { statusTone } from './orderStatus';

// Dashboard card with one badge per order status, e.g. "Shipped: 4"
export default function OrdersByStatus({ counts }) {
  const entries = Object.entries(counts);

  return (
    <div className="order-card">
      <h6 className="fw-bold text-uppercase mb-3">Orders by Status</h6>
      <div className="d-flex flex-wrap gap-2">
        {entries.length === 0 && <p className="text-secondary mb-0">No orders yet.</p>}
        {entries.map(([status, count]) => (
          <StatusBadge key={status} tone={statusTone(status)}>
            {status}: {count}
          </StatusBadge>
        ))}
      </div>
    </div>
  );
}
