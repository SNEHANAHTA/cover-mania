import { useState } from 'react';
import { Alert, Button, Col, Form, Row, Spinner } from 'react-bootstrap';
import { Link, useParams } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { ArrowLeft, Printer, Save } from 'lucide-react';
import PackingSlip from '../../components/admin/PackingSlip';
import PrintArea from '../../components/admin/PrintArea';
import StatusBadge from '../../components/admin/StatusBadge';
import { ORDER_STATUSES, statusTone } from '../../components/admin/orderStatus';
import { useAdminRequest, useAdminResource } from '../../hooks/useAdminApi';
import { orderSaved } from '../../store/adminSlice';
import { COURIERS, formatOrderDateTime, itemPhone, itemUnitPrice, shippingAddress } from '../../utils/adminOrders';
import { formatPrice, pluralize } from '../../utils/format';

import ProductImage from '../../components/ProductImage';
const fulfilmentOf = (order) => ({
  status: order.status,
  courier: order.courier || '',
  tracking_number: order.tracking_number || '',
  tracking_url: order.tracking_url || '',
  admin_note: order.admin_note || '',
});

// Status, courier / tracking and a private note, saved together
function FulfilmentForm({ order, onSaved }) {
  const request = useAdminRequest();
  const [form, setForm] = useState(() => fulfilmentOf(order));
  const [state, setState] = useState({ saving: false, error: '', saved: false });
  const dirty = JSON.stringify(form) !== JSON.stringify(fulfilmentOf(order));
  const set = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
    setState((s) => ({ ...s, saved: false }));
  };

  const save = async (e) => {
    e.preventDefault();
    setState({ saving: true, error: '', saved: false });
    try {
      const updated = await request(`/orders/${order.id}`, { method: 'PUT', body: form });
      onSaved(updated);
      setForm(fulfilmentOf(updated));
      setState({ saving: false, error: '', saved: true });
    } catch (err) {
      setState({ saving: false, error: err.message, saved: false });
    }
  };

  return (
    <Form className="order-card" onSubmit={save}>
      <h2 className="h6 fw-bold text-uppercase mb-3">Fulfilment</h2>
      <Form.Group className="mb-3" controlId="order-status">
        <Form.Label className="small fw-bold text-uppercase">Status</Form.Label>
        <Form.Select className="custom-brutalist-select" value={form.status} onChange={set('status')}>
          {ORDER_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </Form.Select>
      </Form.Group>
      <Form.Group className="mb-3" controlId="order-courier">
        <Form.Label className="small fw-bold text-uppercase">Courier</Form.Label>
        <Form.Control className="customizer-select" list="courier-list" maxLength={100} value={form.courier} onChange={set('courier')} placeholder="e.g. Delhivery" />
        <datalist id="courier-list">{COURIERS.map((c) => <option key={c} value={c} />)}</datalist>
      </Form.Group>
      <Form.Group className="mb-3" controlId="order-tracking">
        <Form.Label className="small fw-bold text-uppercase">Tracking number</Form.Label>
        <Form.Control className="customizer-select" maxLength={100} value={form.tracking_number} onChange={set('tracking_number')} />
      </Form.Group>
      <Form.Group className="mb-3" controlId="order-tracking-url">
        <Form.Label className="small fw-bold text-uppercase">Tracking link <span className="text-secondary text-lowercase fw-normal">(optional)</span></Form.Label>
        <Form.Control className="customizer-select" type="url" maxLength={500} value={form.tracking_url} onChange={set('tracking_url')} placeholder="https://" />
      </Form.Group>
      <Form.Group className="mb-3" controlId="order-note">
        <Form.Label className="small fw-bold text-uppercase">Private note</Form.Label>
        <Form.Control className="customizer-select" as="textarea" rows={3} maxLength={5000} value={form.admin_note} onChange={set('admin_note')} placeholder="Only admins see this" />
      </Form.Group>
      <p className="small text-secondary">
        The customer sees the courier and tracking number on their account page. When the status changes they get an
        email too, if emails are switched on in <Link to="/admin/settings">Settings</Link>.
      </p>
      {state.error && <Alert variant="danger" className="fw-bold py-2">{state.error}</Alert>}
      <div className="d-flex align-items-center gap-3">
        <Button type="submit" className="btn-primary-custom d-inline-flex align-items-center gap-2" disabled={!dirty || state.saving}>
          <Save size={16} /> {state.saving ? 'Saving…' : 'Save changes'}
        </Button>
        {state.saved && !dirty && <span className="small fw-bold" role="status">Saved</span>}
      </div>
    </Form>
  );
}

const AdminOrderDetail = () => {
  const { id } = useParams();
  const dispatch = useDispatch();
  const { data: order, setData, loading, error } = useAdminResource(`/orders/${id}`);

  if (loading && !order) return <div className="d-flex justify-content-center py-5"><Spinner animation="border" /></div>;
  if (!order) {
    return (
      <div>
        <Link to="/admin/orders" className="admin-back-link"><ArrowLeft size={16} /> All orders</Link>
        <Alert variant="danger" className="fw-bold mt-3">{error || 'Order not found'}</Alert>
      </div>
    );
  }

  const saved = (updated) => {
    setData((prev) => ({ ...prev, ...updated }));
    dispatch(orderSaved(updated));
  };
  const subtotal = order.subtotal != null ? Number(order.subtotal)
    : order.items.reduce((sum, i) => sum + itemUnitPrice(i) * i.quantity, 0);

  return (
    <div>
      <Link to="/admin/orders" className="admin-back-link"><ArrowLeft size={16} /> All orders</Link>

      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 my-3">
        <div>
          <h1 className="section-title-sm fw-bold mb-1">Order {order.order_number}</h1>
          <div className="d-flex flex-wrap align-items-center gap-2 small text-secondary fw-bold">
            {formatOrderDateTime(order.created_at)}
            <StatusBadge tone={statusTone(order.status)}>{order.status}</StatusBadge>
            <StatusBadge tone={order.payment_status === 'paid' ? 'green' : 'light'}>{order.payment_status}</StatusBadge>
          </div>
        </div>
        <Button variant="ink" className="d-inline-flex align-items-center gap-2" onClick={() => window.print()}>
          <Printer size={16} /> Print packing slip
        </Button>
      </div>

      <Row className="g-3">
        <Col xl={8}>
          <div className="order-card p-0 admin-table-card mb-3">
            <table className="table admin-table mb-0">
              <thead>
                <tr><th>Design</th><th>Phone</th><th>Cover</th><th className="text-end">Qty</th><th className="text-end">Price</th></tr>
              </thead>
              <tbody>
                {order.items.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <div className="d-flex align-items-center gap-2">
                        {item.image && <ProductImage src={item.image} size="thumb" className="admin-product-thumb" />}
                        {item.product_id
                          ? <Link to={`/product/${item.product_id}`} target="_blank" className="fw-bold text-reset">{item.title}</Link>
                          : <span className="fw-bold">{item.title}</span>}
                      </div>
                    </td>
                    <td>{itemPhone(item) || '—'}</td>
                    <td>{item.coverType || '—'}</td>
                    <td className="text-end fw-bold">{item.quantity}</td>
                    <td className="text-end">{formatPrice(itemUnitPrice(item) * item.quantity)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <dl className="admin-order-sums">
              <div><dt>Subtotal</dt><dd>{formatPrice(subtotal)}</dd></div>
              {Number(order.discount) > 0 && <div><dt>Coupon {order.coupon_code}</dt><dd>−{formatPrice(order.discount)}</dd></div>}
              <div><dt>Shipping</dt><dd>{Number(order.shipping_fee) ? formatPrice(order.shipping_fee) : 'Free'}</dd></div>
              <div className="is-total"><dt>Total paid</dt><dd>{formatPrice(order.total)}</dd></div>
            </dl>
          </div>

          <Row className="g-3">
            <Col md={6}>
              <div className="order-card h-100">
                <h2 className="h6 fw-bold text-uppercase mb-3">Customer</h2>
                <div className="fw-bold">{order.customer_name}</div>
                <a href={`mailto:${order.customer_email}`} className="small text-reset">{order.customer_email}</a>
                <div className="small text-secondary mt-2">
                  {pluralize(order.customer_order_count || 1, 'order')} in total ·{' '}
                  <Link to={`/admin/customers?open=${order.user_id}`} className="text-reset fw-bold">View customer</Link>
                </div>
              </div>
            </Col>
            <Col md={6}>
              <div className="order-card h-100">
                <h2 className="h6 fw-bold text-uppercase mb-3">Ship to</h2>
                <div className="fw-bold">{order.ship_name}</div>
                <div className="small">{shippingAddress(order).map((line) => <div key={line}>{line}</div>)}</div>
                <a href={`tel:${order.ship_phone}`} className="small text-reset fw-bold">{order.ship_phone}</a>
              </div>
            </Col>
            <Col xs={12}>
              <div className="order-card small">
                <h2 className="h6 fw-bold text-uppercase mb-2">Payment</h2>
                <div>Razorpay payment: <code>{order.razorpay_payment_id || '—'}</code></div>
                <div>Razorpay order: <code>{order.razorpay_order_id || '—'}</code></div>
              </div>
            </Col>
          </Row>
        </Col>

        <Col xl={4}>
          <FulfilmentForm key={order.id} order={order} onSaved={saved} />
        </Col>
      </Row>

      <PrintArea>
        <PackingSlip order={order} />
      </PrintArea>
    </div>
  );
};

export default AdminOrderDetail;
