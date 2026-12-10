import { memo } from 'react';
import { Form } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import StatusBadge from './StatusBadge';
import { ORDER_STATUSES } from './orderStatus';
import { formatPrice } from '../../utils/format';
import { formatOrderDate, itemPhone } from '../../utils/adminOrders';

// One row of the admin orders table. Memoised: changing one order's status re-renders only its row.
function OrderRow({ order, onStatusChange }) {
  return (
    <tr>
      <td className="fw-bold">
        <Link to={`/admin/orders/${order.id}`} className="text-reset">{order.order_number}</Link>
        {order.tracking_number && <div className="small text-secondary fw-normal">{order.courier || 'Tracking'}: {order.tracking_number}</div>}
      </td>
      <td>
        <div className="fw-bold">{order.customer_name}</div>
        <div className="text-secondary small">{order.customer_email}</div>
      </td>
      <td>
        <ul className="list-unstyled d-flex flex-column gap-1 mb-0 admin-order-items">
          {order.items.map((item) => (
            <li key={item.id} className="small">
              <span className="fw-bold">{item.title} &times; {item.quantity}</span>
              {(item.model || item.coverType) && (
                <div className="text-secondary">{[itemPhone(item), item.coverType].filter(Boolean).join(' · ')}</div>
              )}
            </li>
          ))}
        </ul>
      </td>
      <td className="small">
        {order.ship_name ? (
          <>
            <div className="fw-bold">{order.ship_name}</div>
            <div>{order.ship_phone}</div>
            <div>{order.ship_city}, {order.ship_state} - {order.ship_pincode}</div>
          </>
        ) : '—'}
      </td>
      <td className="fw-bold admin-order-total">
        {formatPrice(order.total)}
        {Number(order.discount) > 0 && <div className="small text-secondary fw-normal">{order.coupon_code} −{formatPrice(order.discount)}</div>}
      </td>
      <td>
        <StatusBadge tone={order.payment_status === 'paid' ? 'green' : 'light'}>{order.payment_status}</StatusBadge>
      </td>
      <td>
        {/* Saves as soon as a new status is picked */}
        <Form.Select
          size="sm"
          className="custom-brutalist-select admin-status-select"
          value={order.status}
          aria-label={`Status of order ${order.order_number}`}
          onChange={(e) => onStatusChange(order.id, e.target.value)}
        >
          {ORDER_STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}
        </Form.Select>
      </td>
      <td className="small text-secondary text-nowrap">{formatOrderDate(order.created_at)}</td>
    </tr>
  );
}

export default memo(OrderRow);
