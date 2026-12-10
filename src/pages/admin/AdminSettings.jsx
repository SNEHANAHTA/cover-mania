import { useState } from 'react';
import { Alert, Button, Col, Form, Row, Spinner } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { ArrowDown, ArrowUp, Check, Plus, Save, X } from 'lucide-react';
import { useAdminRequest, useAdminResource } from '../../hooks/useAdminApi';
import { useCategories } from '../../hooks/useStoreOptions';
import { storeSettingsSaved } from '../../store/optionsSlice';
import { coverTypes } from '../../utils/mockData';

// Server settings -> form values (numbers as text while they're being typed)
const toForm = (s) => ({
  coverPrices: Object.fromEntries(coverTypes.map((t) => [t, String(s.coverPrices?.[t] ?? '')])),
  shippingFee: String(s.shippingFee),
  freeShippingOver: String(s.freeShippingOver),
  announcements: s.announcements.length ? s.announcements : [''],
  homeCategoryIds: s.homeCategoryIds,
  notifyCustomers: s.notifyCustomers !== false,
});

const toBody = (f) => ({
  coverPrices: Object.fromEntries(coverTypes.map((t) => [t, Number(f.coverPrices[t])])),
  shippingFee: Number(f.shippingFee),
  freeShippingOver: Number(f.freeShippingOver),
  announcements: f.announcements.map((a) => a.trim()).filter(Boolean),
  homeCategoryIds: f.homeCategoryIds,
  notifyCustomers: f.notifyCustomers,
});

const Section = ({ title, hint, children }) => (
  <section className="order-card mb-3">
    <h2 className="h6 fw-bold text-uppercase mb-1">{title}</h2>
    {hint && <p className="small text-secondary mb-3">{hint}</p>}
    {children}
  </section>
);

const RupeeInput = ({ id, label, value, onChange, min = 0 }) => (
  <>
    <Form.Label htmlFor={id} className="small fw-bold">{label}</Form.Label>
    <div className="input-group">
      <span className="input-group-text fw-bold">₹</span>
      <Form.Control id={id} type="number" min={min} step="1" required className="customizer-select" value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  </>
);

// The form, started from the saved settings (`data`); onSaved(newSettings) after a save
function SettingsForm({ data, onSaved }) {
  const dispatch = useDispatch();
  const request = useAdminRequest();
  const categories = useCategories();
  const [form, setForm] = useState(() => toForm(data));
  const [status, setStatus] = useState({ saving: false, error: '', saved: false });

  const dirty = JSON.stringify(toBody(form)) !== JSON.stringify(toBody(toForm(data)));
  const set = (name, value) => {
    setForm((f) => ({ ...f, [name]: typeof value === 'function' ? value(f[name]) : value }));
    setStatus((s) => ({ ...s, saved: false }));
  };
  const setAnnouncement = (i, text) => set('announcements', (list) => list.map((a, j) => (j === i ? text : a)));
  const moveAnnouncement = (i, by) => set('announcements', (list) => {
    const next = [...list];
    [next[i], next[i + by]] = [next[i + by], next[i]];
    return next;
  });
  const toggleHomeCategory = (id) => set('homeCategoryIds', (ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));

  const save = async (e) => {
    e.preventDefault();
    setStatus({ saving: true, error: '', saved: false });
    try {
      const saved = await request('/settings', { method: 'PUT', body: toBody(form) });
      onSaved(saved);
      setForm(toForm(saved));
      dispatch(storeSettingsSaved(saved));
      setStatus({ saving: false, error: '', saved: true });
    } catch (err) {
      setStatus({ saving: false, error: err.message, saved: false });
    }
  };

  return (
    <Form onSubmit={save}>
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
        <h1 className="section-title-sm fw-bold mb-0">Settings</h1>
      </div>

      <Section title="Cover prices" hint="What each cover type costs. A product can have its own prices instead (edit it on the Products page).">
        <Row className="g-3">
          {coverTypes.map((type) => (
            <Col key={type} sm={4}>
              <RupeeInput id={`price-${type}`} label={type} min={1} value={form.coverPrices[type]} onChange={(v) => set('coverPrices', (p) => ({ ...p, [type]: v }))} />
            </Col>
          ))}
        </Row>
      </Section>

      <Section title="Shipping" hint="Orders whose items add up to the free-shipping amount or more ship free (coupons don't change this). Set it to 0 to always ship free.">
        <Row className="g-3">
          <Col sm={6} md={4}>
            <RupeeInput id="shipping-fee" label="Shipping fee" value={form.shippingFee} onChange={(v) => set('shippingFee', v)} />
          </Col>
          <Col sm={6} md={4}>
            <RupeeInput id="free-shipping" label="Free shipping on orders over" value={form.freeShippingOver} onChange={(v) => set('freeShippingOver', v)} />
          </Col>
        </Row>
      </Section>

      <Section title="Announcement bar" hint="The messages scrolling above the header. Remove them all to hide the bar.">
        <ol className="list-unstyled d-flex flex-column gap-2 mb-2">
          {form.announcements.map((text, i) => (
            // Messages are edited in place, so position is their identity
            <li key={i} className="d-flex gap-2">
              <Form.Control className="customizer-select" maxLength={120} aria-label={`Message ${i + 1}`} value={text} onChange={(e) => setAnnouncement(i, e.target.value)} />
              <Button variant="ink-outline" size="sm" aria-label={`Move message ${i + 1} up`} disabled={i === 0} onClick={() => moveAnnouncement(i, -1)}><ArrowUp size={14} /></Button>
              <Button variant="ink-outline" size="sm" aria-label={`Move message ${i + 1} down`} disabled={i === form.announcements.length - 1} onClick={() => moveAnnouncement(i, 1)}><ArrowDown size={14} /></Button>
              <Button variant="outline-danger" size="sm" aria-label={`Remove message ${i + 1}`} onClick={() => set('announcements', (list) => list.filter((_, j) => j !== i))}><X size={14} /></Button>
            </li>
          ))}
        </ol>
        {form.announcements.length < 10 && (
          <Button size="sm" variant="ink-outline" className="d-inline-flex align-items-center gap-1" onClick={() => set('announcements', (list) => [...list, ''])}>
            <Plus size={14} /> Add a message
          </Button>
        )}
      </Section>

      <Section
        title="Home page collections"
        hint="The round collection pills under the home page hero, after “All Covers”, in the order you tick them. Tick none to show the built-in set."
      >
        {categories.length ? (
          <div className="d-flex flex-wrap gap-2">
            {categories.map((c) => {
              const position = form.homeCategoryIds.indexOf(c.id);
              const on = position !== -1;
              return (
                <Button key={c.id} variant="chip" active={on} aria-pressed={on} className="d-inline-flex align-items-center gap-1" onClick={() => toggleHomeCategory(c.id)}>
                  {on ? <><Check size={14} strokeWidth={2.5} /> {position + 1}.</> : null} {c.name}
                </Button>
              );
            })}
          </div>
        ) : (
          <p className="small mb-0">No categories yet. <Link to="/admin/categories">Create some</Link> first.</p>
        )}
        <p className="small text-secondary mt-3 mb-0">
          The “Featured picks” row shows the products marked as Top Drops (Products page).
        </p>
      </Section>

      <Section title="Emails">
        <Form.Check
          type="switch"
          id="notify-customers"
          className="admin-switch fw-bold mb-3"
          label="Email customers when their order's status changes (with the tracking number once it's added)"
          checked={form.notifyCustomers}
          onChange={(e) => set('notifyCustomers', e.target.checked)}
        />
        <ul className="small mb-0 admin-mail-status">
          <li>
            Sending email: <strong>{data.mailConfigured ? 'set up' : 'not set up'}</strong>
            {!data.mailConfigured && <> — add SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS and MAIL_FROM to backend/.env and restart the server. Until then no emails are sent.</>}
          </li>
          <li>
            New-order alerts to you: <strong>{data.adminAlertEmail ? 'on' : 'off'}</strong>
            {!data.adminAlertEmail && <> — add ADMIN_ALERT_EMAIL (your address) to backend/.env to get an email for every paid order.</>}
          </li>
        </ul>
      </Section>

      {/* Stays in view while there are unsaved changes */}
      <div className={`admin-save-bar order-card d-flex flex-wrap align-items-center gap-3${dirty ? ' is-dirty' : ''}`}>
        <Button type="submit" className="btn-primary-custom d-inline-flex align-items-center gap-2" disabled={!dirty || status.saving}>
          <Save size={16} /> {status.saving ? 'Saving…' : 'Save settings'}
        </Button>
        {status.saved && !dirty && <span className="fw-bold small" role="status">Saved. The shop uses the new settings now.</span>}
        {dirty && !status.saving && <span className="small text-secondary fw-bold">Unsaved changes</span>}
        {status.error && <span className="text-danger fw-bold small" role="alert">{status.error}</span>}
      </div>
    </Form>
  );
}

const AdminSettings = () => {
  const { data, setData, loading, error } = useAdminResource('/settings');
  if (data) return <SettingsForm data={data} onSaved={setData} />;
  return loading
    ? <div className="d-flex justify-content-center py-5"><Spinner animation="border" /></div>
    : <Alert variant="danger" className="fw-bold">{error || 'Could not load the settings.'}</Alert>;
};

export default AdminSettings;
