import { useState } from 'react';
import { Alert, Form, Modal, Spinner } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import StatusBadge from './StatusBadge';
import { statusTone } from './orderStatus';
import { useAdminRequest, useAdminResource } from '../../hooks/useAdminApi';
import { formatOrderDate } from '../../utils/adminOrders';
import { formatPrice } from '../../utils/format';

// One customer: their orders and addresses, and the switch that gives them admin access.
// onAdminChange(id, isAdmin) lets the list update.
export default function CustomerModal({ customerId, onHide, onAdminChange }) {
  const me = useSelector((state) => state.auth.user);
  const request = useAdminRequest();
  const { data: customer, setData, loading, error } = useAdminResource(`/customers/${customerId}`);
  const [saving, setSaving] = useState({ busy: false, error: '' });

  const toggleAdmin = async (on) => {
    setSaving({ busy: true, error: '' });
    try {
      await request(`/customers/${customerId}/admin`, { method: 'PUT', body: { is_admin: on } });
      setData((c) => ({ ...c, is_admin: on }));
      onAdminChange(customerId, on);
      setSaving({ busy: false, error: '' });
    } catch (err) {
      setSaving({ busy: false, error: err.message });
    }
  };

  const isMe = me?.id === customerId;

  return (
    <Modal show onHide={onHide} centered size="lg" scrollable>
      <Modal.Header closeButton>
        <Modal.Title className="fw-bold">{customer?.name || 'Customer'}</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        {loading && !customer && <div className="d-flex justify-content-center py-4"><Spinner animation="border" /></div>}
        {error && <Alert variant="danger" className="fw-bold">{error}</Alert>}
        {customer && (
          <>
            <p className="mb-3">
              <a href={`mailto:${customer.email}`} className="fw-bold text-reset">{customer.email}</a>
              <span className="text-secondary small"> · {customer.google ? 'Signs in with Google' : 'Signs in with a password'}</span>
            </p>

            <div className="order-card mb-3">
              <Form.Check
                type="switch"
                id="customer-admin"
                className="admin-switch fw-bold"
                label="Admin access (can open this admin panel)"
                checked={customer.is_admin}
                disabled={isMe || saving.busy}
                onChange={(e) => toggleAdmin(e.target.checked)}
              />
              <p className="small text-secondary mb-0 mt-1">
                {isMe ? "This is you: you can't remove your own access." : 'Takes effect the next time they log in.'}
              </p>
              {saving.error && <p className="small text-danger fw-bold mb-0 mt-1">{saving.error}</p>}
            </div>

            <h2 className="h6 fw-bold text-uppercase">Orders</h2>
            {customer.orders.length ? (
              <ul className="list-unstyled d-flex flex-column gap-2 mb-3">
                {customer.orders.map((o) => (
                  <li key={o.id} className="order-card py-2 d-flex flex-wrap align-items-center gap-2 justify-content-between">
                    <div>
                      <Link to={`/admin/orders/${o.id}`} className="fw-bold text-reset" onClick={onHide}>{o.order_number}</Link>
                      <div className="small text-secondary">{formatOrderDate(o.created_at)} · {o.items.reduce((n, i) => n + i.quantity, 0)} items</div>
                    </div>
                    <div className="d-flex align-items-center gap-2">
                      <StatusBadge tone={statusTone(o.status)}>{o.status}</StatusBadge>
                      <strong>{formatPrice(o.total)}</strong>
                    </div>
                  </li>
                ))}
              </ul>
            ) : <p className="small text-secondary">No orders yet.</p>}

            <h2 className="h6 fw-bold text-uppercase">Saved addresses</h2>
            {customer.addresses.length ? (
              <ul className="list-unstyled d-flex flex-column gap-2 mb-0">
                {customer.addresses.map((a) => (
                  <li key={a.id} className="small">
                    <strong>{a.full_name}</strong>{a.is_default ? ' (default)' : ''} · {a.phone}<br />
                    {[a.line1, a.line2, a.city, a.state, a.pincode].filter(Boolean).join(', ')}
                  </li>
                ))}
              </ul>
            ) : <p className="small text-secondary mb-0">None saved.</p>}
          </>
        )}
      </Modal.Body>
    </Modal>
  );
}
