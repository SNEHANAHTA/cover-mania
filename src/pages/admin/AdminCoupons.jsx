import { useState } from 'react';
import { Alert, Button } from 'react-bootstrap';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import AdminTable from '../../components/admin/AdminTable';
import ConfirmDeleteModal from '../../components/admin/ConfirmDeleteModal';
import CouponFormModal from '../../components/admin/CouponFormModal';
import StatusBadge from '../../components/admin/StatusBadge';
import { useAdminRequest, useAdminResource } from '../../hooks/useAdminApi';
import { formatPrice } from '../../utils/format';

const COLUMNS = ['Code', 'Discount', 'Min. order', 'Used', 'Last day', 'In cart', 'Status', ''];

const today = () => new Date().toISOString().slice(0, 10);

// Active / Expired / Used up / Off
const couponState = (c) => {
  if (!c.active) return { label: 'Off', tone: 'light' };
  if (c.expiresAt && c.expiresAt < today()) return { label: 'Expired', tone: 'secondary' };
  if (c.maxUses != null && c.uses >= c.maxUses) return { label: 'Used up', tone: 'secondary' };
  return { label: 'Active', tone: 'green' };
};

const formatDay = (day) => new Date(`${day}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

const AdminCoupons = () => {
  const request = useAdminRequest();
  const { data: coupons, setData, loading, error } = useAdminResource('/coupons');
  // { coupon } while the form is open (coupon null = new); `n` remounts the form for each opening
  const [editing, setEditing] = useState({ show: false, coupon: null, n: 0 });
  const [deleting, setDeleting] = useState({ show: false, coupon: null, busy: false, error: '' });

  const save = async (values) => {
    try {
      const saved = await request(editing.coupon ? `/coupons/${editing.coupon.id}` : '/coupons', {
        method: editing.coupon ? 'PUT' : 'POST',
        body: values,
      });
      setData((list) => (editing.coupon ? list.map((c) => (c.id === saved.id ? saved : c)) : [saved, ...list]));
      setEditing((e) => ({ ...e, show: false }));
      return '';
    } catch (err) {
      return err.message;
    }
  };

  const remove = async () => {
    setDeleting((d) => ({ ...d, busy: true }));
    try {
      await request(`/coupons/${deleting.coupon.id}`, { method: 'DELETE' });
      setData((list) => list.filter((c) => c.id !== deleting.coupon.id));
      setDeleting((d) => ({ ...d, show: false, busy: false }));
    } catch (err) {
      setDeleting((d) => ({ ...d, busy: false, error: err.message }));
    }
  };

  const open = (coupon) => setEditing((e) => ({ show: true, coupon, n: e.n + 1 }));

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-2">
        <h1 className="section-title-sm fw-bold mb-0">Coupons</h1>
        <Button className="btn-primary-custom d-inline-flex align-items-center gap-2" onClick={() => open(null)}>
          <Plus size={18} /> New coupon
        </Button>
      </div>
      <p className="text-secondary small fw-bold mb-4">
        Customers type a code in the cart (or tap one listed there). The discount comes off the items, before shipping, and is charged at checkout.
      </p>
      {error && <Alert variant="danger" className="fw-bold">{error}</Alert>}

      <AdminTable columns={COLUMNS} loading={loading && !coupons} empty={coupons?.length === 0} emptyText="No coupons yet.">
        {(coupons || []).map((c) => {
          const state = couponState(c);
          return (
            <tr key={c.id}>
              <td>
                <code className="fw-bold text-dark fs-6">{c.code}</code>
                <div className="small text-secondary">{c.label}</div>
              </td>
              <td className="fw-bold text-nowrap">{c.type === 'percent' ? `${c.value}%` : formatPrice(c.value)}</td>
              <td>{c.minOrder ? formatPrice(c.minOrder) : '—'}</td>
              <td className="text-nowrap">
                {c.uses}{c.maxUses != null && ` / ${c.maxUses}`}
                {c.oncePerCustomer && <div className="small text-secondary">once each</div>}
              </td>
              <td className="small text-nowrap">{c.expiresAt ? formatDay(c.expiresAt) : 'No end'}</td>
              <td>{c.showInCart ? 'Listed' : 'Hidden'}</td>
              <td><StatusBadge tone={state.tone}>{state.label}</StatusBadge></td>
              <td className="text-end text-nowrap">
                <Button size="sm" variant="ink-outline" className="me-2" aria-label={`Edit ${c.code}`} onClick={() => open(c)}><Pencil size={14} /></Button>
                <Button size="sm" variant="outline-danger" aria-label={`Delete ${c.code}`} onClick={() => setDeleting({ show: true, coupon: c, busy: false, error: '' })}><Trash2 size={14} /></Button>
              </td>
            </tr>
          );
        })}
      </AdminTable>

      <CouponFormModal key={editing.n} show={editing.show} coupon={editing.coupon} onSave={save} onHide={() => setEditing((e) => ({ ...e, show: false }))} />
      <ConfirmDeleteModal
        show={deleting.show}
        title={`Delete ${deleting.coupon?.code}?`}
        busy={deleting.busy}
        onCancel={() => setDeleting((d) => ({ ...d, show: false }))}
        onConfirm={remove}
      >
        {deleting.error && <Alert variant="danger" className="fw-bold">{deleting.error}</Alert>}
        Customers won&apos;t be able to use this code any more. Orders that used it keep their discount.
        To pause a coupon instead, edit it and switch “Active” off.
      </ConfirmDeleteModal>
    </div>
  );
};

export default AdminCoupons;
