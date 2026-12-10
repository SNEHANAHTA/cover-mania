import { formatPrice } from '../../utils/format';

import ProductImage from '../ProductImage';
// A ranked list with a thin bar per row: covers sold, with the takings beside it.
// rows: [{ key, label, sub?, image?, units, revenue }]. The longest bar takes 65% of the row, leaving room for the numbers.
const LONGEST = 65;
export default function RankedBars({ title, rows, empty = 'No sales in this period.' }) {
  const max = Math.max(1, ...rows.map((r) => r.units));
  return (
    <section className="order-card h-100">
      <h2 className="h6 fw-bold text-uppercase mb-3">{title}</h2>
      {rows.length === 0 ? <p className="small text-secondary mb-0">{empty}</p> : (
        <ol className="list-unstyled mb-0 admin-ranked">
          {rows.map((r) => (
            <li key={r.key}>
              <div className="admin-ranked-label">
                {r.image && <ProductImage src={r.image} size="thumb" />}
                <span className="text-truncate" title={r.label}>{r.label}</span>
                {r.sub && <span className="text-secondary small text-truncate">{r.sub}</span>}
              </div>
              <div className="admin-ranked-bar">
                <span style={{ width: `${(r.units / max) * LONGEST}%` }} />
                <strong>{r.units}</strong>
                <span className="small text-secondary">{formatPrice(r.revenue).replace('.00', '')}</span>
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
