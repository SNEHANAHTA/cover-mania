import { Truck } from 'lucide-react';
import OrderTracker from './OrderTracker';
import { formatPrice } from '../../utils/format';

import ProductImage from '../ProductImage';
const formatOrderDate = (date) =>
  new Date(date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

// "Out for Delivery" -> "is-out-for-delivery"; the badge colours are in Account.css
const statusClass = (status) => `is-${String(status).toLowerCase().replace(/\s+/g, '-')}`;

export default function OrderCard({ order }) {
  return (
    <div className="order-card">
      <div className="d-flex justify-content-between flex-wrap gap-2 mb-2">
        <div>
          <h6 className="fw-bold mb-1">Order #{order.order_number}</h6>
          <small className="text-secondary">{formatOrderDate(order.created_at)}</small>
        </div>
        <div className="text-end">
          <span className={`order-status-badge ${statusClass(order.status)}`}>{order.status}</span>
          <div className="fw-bold text-pink mt-1">{formatPrice(order.total)}</div>
        </div>
      </div>

      {order.status !== 'Cancelled' && <OrderTracker status={order.status} />}

      {order.tracking_number && order.status !== 'Cancelled' && (
        <p className="order-tracking small mb-0 mt-3">
          <Truck size={16} aria-hidden="true" />
          <span>
            {order.courier ? `${order.courier} · ` : ''}Tracking number <strong>{order.tracking_number}</strong>
            {order.tracking_url && (
              <> · <a href={order.tracking_url} target="_blank" rel="noopener noreferrer">Track your parcel</a></>
            )}
          </span>
        </p>
      )}

      <div className="d-flex flex-wrap gap-2 mt-3 border-top border-dark border-2 pt-3">
        {order.items.map((item) => (
          <ProductImage key={item.id} src={item.image} size="thumb" alt={item.title} className="order-item-thumb" title={`${item.title} x${item.quantity}`} />
        ))}
      </div>
    </div>
  );
}
