import { SUPPORT_EMAIL } from '../../utils/storeInfo';
import { formatOrderDate, itemPhone, shippingAddress } from '../../utils/adminOrders';

// The paper that goes in the parcel: who it's for and what's inside (no prices).
export default function PackingSlip({ order }) {
  return (
    <section className="packing-slip">
      <header className="packing-slip-head">
        <img src="/logo.png" alt="CoverMania" />
        <div>
          <h1>Packing slip</h1>
          <p>Order {order.order_number} · {formatOrderDate(order.created_at)}</p>
        </div>
      </header>

      <div className="packing-slip-address">
        <h2>Ship to</h2>
        <p>
          <strong>{order.ship_name}</strong><br />
          {shippingAddress(order).map((line) => <span key={line}>{line}<br /></span>)}
          Phone: {order.ship_phone}
        </p>
      </div>

      <table>
        <thead>
          <tr><th>Design</th><th>Phone</th><th>Cover</th><th>Qty</th><th aria-label="Packed">✓</th></tr>
        </thead>
        <tbody>
          {order.items.map((item) => (
            <tr key={item.id}>
              <td>{item.title}</td>
              <td>{itemPhone(item) || '—'}</td>
              <td>{item.coverType || '—'}</td>
              <td>{item.quantity}</td>
              <td><span className="packing-slip-box" /></td>
            </tr>
          ))}
        </tbody>
      </table>

      <footer>
        Thank you for shopping with CoverMania! Questions about your order? Write to {SUPPORT_EMAIL}.
      </footer>
    </section>
  );
}
