import { useState } from 'react';
import { Alert, Button, Col, Form, Modal, Row } from 'react-bootstrap';

const EMPTY = {
  code: '', type: 'percent', value: '', minOrder: '', label: '', expiresAt: '', maxUses: '',
  active: true, showInCart: true, oncePerCustomer: false,
};

const toForm = (c) => (c ? {
  ...EMPTY,
  ...c,
  value: String(c.value),
  minOrder: c.minOrder ? String(c.minOrder) : '',
  expiresAt: c.expiresAt || '',
  maxUses: c.maxUses == null ? '' : String(c.maxUses),
} : EMPTY);

// Add / edit a coupon. onSave(values) resolves to '' or an error message.
// Mounted fresh for each coupon (keyed by the page), so the form starts from `coupon`.
export default function CouponFormModal({ show, coupon, onSave, onHide }) {
  const [form, setForm] = useState(() => toForm(coupon));
  const [state, setState] = useState({ saving: false, error: '' });
  const set = (name) => (e) => setForm((f) => ({ ...f, [name]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setState({ saving: true, error: '' });
    const error = await onSave({
      ...form,
      code: form.code.trim().toUpperCase(),
      value: Number(form.value),
      minOrder: Number(form.minOrder) || 0,
      maxUses: form.maxUses === '' ? null : Number(form.maxUses),
      expiresAt: form.expiresAt || null,
    });
    setState({ saving: false, error });
  };

  const off = form.value ? (form.type === 'percent' ? `${form.value}% off` : `₹${form.value} off`) : '';
  const autoLabel = off && (Number(form.minOrder) > 0 ? `${off} on orders above ₹${form.minOrder}` : `${off} your order`);

  return (
    <Modal show={show} onHide={onHide} centered>
      <Modal.Header closeButton>
        <Modal.Title className="fw-bold">{coupon ? `Edit ${coupon.code}` : 'New coupon'}</Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          {state.error && <Alert variant="danger" className="fw-bold">{state.error}</Alert>}
          <Form.Group className="mb-3" controlId="coupon-code">
            <Form.Label className="fw-bold small text-uppercase">Code *</Form.Label>
            <Form.Control className="customizer-select text-uppercase" required pattern="[A-Za-z0-9_\-]{3,40}" title="3 to 40 letters, numbers, - or _" value={form.code} onChange={set('code')} placeholder="e.g. DIWALI15" />
          </Form.Group>
          <Row className="g-3 mb-3">
            <Col xs={6}>
              <Form.Group controlId="coupon-type">
                <Form.Label className="fw-bold small text-uppercase">Discount</Form.Label>
                <Form.Select className="custom-brutalist-select" value={form.type} onChange={set('type')}>
                  <option value="percent">Percentage (%)</option>
                  <option value="flat">Fixed amount (₹)</option>
                </Form.Select>
              </Form.Group>
            </Col>
            <Col xs={6}>
              <Form.Group controlId="coupon-value">
                <Form.Label className="fw-bold small text-uppercase">{form.type === 'percent' ? 'Percent off *' : 'Rupees off *'}</Form.Label>
                <Form.Control className="customizer-select" type="number" required min="1" max={form.type === 'percent' ? 100 : undefined} step="any" value={form.value} onChange={set('value')} />
              </Form.Group>
            </Col>
            <Col xs={6}>
              <Form.Group controlId="coupon-min">
                <Form.Label className="fw-bold small text-uppercase">Minimum order (₹)</Form.Label>
                <Form.Control className="customizer-select" type="number" min="0" step="1" placeholder="None" value={form.minOrder} onChange={set('minOrder')} />
              </Form.Group>
            </Col>
            <Col xs={6}>
              <Form.Group controlId="coupon-expires">
                <Form.Label className="fw-bold small text-uppercase">Last day</Form.Label>
                <Form.Control className="customizer-select" type="date" value={form.expiresAt} onChange={set('expiresAt')} />
              </Form.Group>
            </Col>
            <Col xs={6}>
              <Form.Group controlId="coupon-max">
                <Form.Label className="fw-bold small text-uppercase">Usage limit</Form.Label>
                <Form.Control className="customizer-select" type="number" min="1" step="1" placeholder="No limit" value={form.maxUses} onChange={set('maxUses')} />
              </Form.Group>
            </Col>
          </Row>
          <Form.Group className="mb-3" controlId="coupon-label">
            <Form.Label className="fw-bold small text-uppercase">Text in the cart</Form.Label>
            <Form.Control className="customizer-select" maxLength={150} placeholder={autoLabel || 'Written for you from the discount'} value={form.label} onChange={set('label')} />
          </Form.Group>
          <Form.Check type="switch" id="coupon-active" className="admin-switch fw-bold mb-2" label="Active (can be used)" checked={form.active} onChange={set('active')} />
          <Form.Check type="switch" id="coupon-show" className="admin-switch fw-bold mb-2" label="List it in the cart's offers (otherwise customers must know the code)" checked={form.showInCart} onChange={set('showInCart')} />
          <Form.Check type="switch" id="coupon-once" className="admin-switch fw-bold" label="Once per customer" checked={form.oncePerCustomer} onChange={set('oncePerCustomer')} />
        </Modal.Body>
        <Modal.Footer>
          <Button variant="ink-outline" onClick={onHide}>Cancel</Button>
          <Button type="submit" className="btn-primary-custom" disabled={state.saving}>{state.saving ? 'Saving…' : coupon ? 'Save changes' : 'Create coupon'}</Button>
        </Modal.Footer>
      </Form>
    </Modal>
  );
}
