// Pill label for an order or payment status. `tone` is one of the admin-tone-* colours in Admin.css.
export default function StatusBadge({ tone = 'light', children }) {
  return <span className={`order-status-badge admin-tone-${tone}`}>{children}</span>;
}
