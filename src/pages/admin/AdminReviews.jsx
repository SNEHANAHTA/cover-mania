import { useMemo, useState } from 'react';
import { Alert, Button, ButtonGroup } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { Check, EyeOff, Star, Trash2 } from 'lucide-react';
import StatusBadge from '../../components/admin/StatusBadge';
import { useAdminRequest, useAdminResource } from '../../hooks/useAdminApi';
import { formatOrderDate } from '../../utils/adminOrders';

import ProductImage from '../../components/ProductImage';
const TABS = [
  { key: 'pending', label: 'Waiting' },
  { key: 'approved', label: 'Shown' },
  { key: 'hidden', label: 'Hidden' },
];
const TONES = { pending: 'accent', approved: 'green', hidden: 'light' };

const Stars = ({ rating }) => (
  <span className="admin-stars" role="img" aria-label={`${rating} out of 5 stars`}>
    {[1, 2, 3, 4, 5].map((n) => <Star key={n} size={14} fill={n <= rating ? 'currentColor' : 'none'} aria-hidden="true" />)}
  </span>
);

// New reviews wait here until approved; only approved ones show on the product page
const AdminReviews = () => {
  const request = useAdminRequest();
  const { data: reviews, setData, loading, error: loadError } = useAdminResource('/reviews');
  const [tab, setTab] = useState('pending');
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState('');

  const counts = useMemo(() => (reviews || []).reduce((acc, r) => ({ ...acc, [r.status]: (acc[r.status] || 0) + 1 }), {}), [reviews]);
  const shown = (reviews || []).filter((r) => r.status === tab);

  const act = async (review, status) => {
    setBusy(review.id);
    setError('');
    try {
      if (status === 'delete') {
        await request(`/reviews/${review.id}`, { method: 'DELETE' });
        setData((list) => list.filter((r) => r.id !== review.id));
      } else {
        await request(`/reviews/${review.id}`, { method: 'PUT', body: { status } });
        setData((list) => list.map((r) => (r.id === review.id ? { ...r, status } : r)));
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(null);
    }
  };

  return (
    <div>
      <h1 className="section-title-sm fw-bold mb-2">Reviews</h1>
      <p className="small text-secondary fw-bold mb-4">Reviews from the product pages. Only the ones you approve are shown to shoppers.</p>
      {(loadError || error) && <Alert variant="danger" className="fw-bold">{loadError || error}</Alert>}

      <ButtonGroup className="mb-3 flex-wrap" aria-label="Review status">
        {TABS.map((t) => (
          <Button key={t.key} variant="chip" active={tab === t.key} aria-pressed={tab === t.key} onClick={() => setTab(t.key)}>
            {t.label} ({counts[t.key] || 0})
          </Button>
        ))}
      </ButtonGroup>

      {loading && !reviews && <p className="fw-bold">Loading…</p>}
      {reviews && !shown.length && <div className="order-card text-center fw-bold py-4">No reviews here.</div>}

      <ul className="list-unstyled d-flex flex-column gap-3">
        {shown.map((r) => (
          <li key={r.id} className="order-card">
            <div className="d-flex flex-wrap gap-3 align-items-start">
              {r.product_image && <ProductImage src={r.product_image} size="thumb" className="admin-product-thumb" />}
              <div className="flex-grow-1 min-w-0">
                <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
                  <Stars rating={r.rating} />
                  <strong>{r.name}</strong>
                  <a href={`mailto:${r.email}`} className="small text-secondary">{r.email}</a>
                  <span className="small text-secondary">· {formatOrderDate(r.created_at)}</span>
                  <StatusBadge tone={TONES[r.status]}>{TABS.find((t) => t.key === r.status)?.label}</StatusBadge>
                </div>
                <div className="small mb-2">
                  on <Link to={`/product/${r.product_id}`} target="_blank" className="fw-bold text-reset">{r.product_title}</Link>
                </div>
                <p className="mb-0 admin-review-body">{r.body}</p>
              </div>
            </div>
            <div className="d-flex flex-wrap gap-2 mt-3">
              {r.status !== 'approved' && (
                <Button size="sm" variant="ink" className="d-inline-flex align-items-center gap-1" disabled={busy === r.id} onClick={() => act(r, 'approved')}>
                  <Check size={14} /> Approve
                </Button>
              )}
              {r.status !== 'hidden' && (
                <Button size="sm" variant="ink-outline" className="d-inline-flex align-items-center gap-1" disabled={busy === r.id} onClick={() => act(r, 'hidden')}>
                  <EyeOff size={14} /> Hide
                </Button>
              )}
              <Button size="sm" variant="outline-danger" className="d-inline-flex align-items-center gap-1 ms-auto" disabled={busy === r.id} onClick={() => act(r, 'delete')}>
                <Trash2 size={14} /> Delete
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default AdminReviews;
