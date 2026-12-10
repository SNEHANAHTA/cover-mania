import { useMemo, useState } from 'react';
import { Alert, Button, Form } from 'react-bootstrap';
import { useSearchParams } from 'react-router-dom';
import { Download, Search } from 'lucide-react';
import AdminTable from '../../components/admin/AdminTable';
import CustomerModal from '../../components/admin/CustomerModal';
import StatusBadge from '../../components/admin/StatusBadge';
import { useAdminResource } from '../../hooks/useAdminApi';
import { downloadCsv, formatOrderDate } from '../../utils/adminOrders';
import { formatPrice, pluralize } from '../../utils/format';

const COLUMNS = ['Customer', 'Orders', 'Spent', 'Last order', 'Role', ''];

const SORTS = {
  newest: { label: 'Newest sign-ups', compare: (a, b) => b.id - a.id },
  spent: { label: 'Most spent', compare: (a, b) => b.totalSpent - a.totalSpent },
  orders: { label: 'Most orders', compare: (a, b) => b.orderCount - a.orderCount },
  recent: { label: 'Ordered most recently', compare: (a, b) => new Date(b.lastOrderAt || 0) - new Date(a.lastOrderAt || 0) },
};

const toCsv = (customers) => [
  ['Name', 'Email', 'Orders', 'Spent', 'Last order', 'Admin'],
  ...customers.map((c) => [c.name, c.email, c.orderCount, c.totalSpent.toFixed(2), c.lastOrderAt ? formatOrderDate(c.lastOrderAt) : '', c.is_admin ? 'yes' : 'no']),
].map((row) => row.map((v) => {
  const text = String(v ?? '');
  const safe = /^[=+\-@]/.test(text) ? `'${text}` : text;
  return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}).join(',')).join('\r\n');

const AdminCustomers = () => {
  const { data: customers, setData, loading, error } = useAdminResource('/customers');
  const [params, setParams] = useSearchParams();
  const openId = Number(params.get('open')) || null;
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState('newest');

  const shown = useMemo(() => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    return (customers || [])
      .filter((c) => words.every((w) => `${c.name} ${c.email}`.toLowerCase().includes(w)))
      .sort(SORTS[sort].compare);
  }, [customers, query, sort]);

  const open = (id) => setParams(id ? { open: String(id) } : {});
  const adminChanged = (id, isAdmin) => setData((list) => list?.map((c) => (c.id === id ? { ...c, is_admin: isAdmin } : c)));
  const buyers = (customers || []).filter((c) => c.orderCount > 0).length;

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-4">
        <div>
          <h1 className="section-title-sm fw-bold mb-1">Customers</h1>
          {customers && <p className="small text-secondary fw-bold mb-0">{pluralize(customers.length, 'account')}, {buyers} with orders</p>}
        </div>
        <Button variant="ink" className="d-inline-flex align-items-center gap-2" disabled={!shown.length}
          onClick={() => downloadCsv(`covermania-customers-${new Date().toISOString().slice(0, 10)}.csv`, toCsv(shown))}>
          <Download size={16} /> Export CSV
        </Button>
      </div>
      {error && <Alert variant="danger" className="fw-bold">{error}</Alert>}

      <div className="order-card mb-3 d-flex flex-wrap gap-2 align-items-center">
        <div className="position-relative flex-grow-1">
          <Search size={16} className="admin-search-icon" aria-hidden="true" />
          <Form.Control className="customizer-select admin-search-input" placeholder="Search name or email" aria-label="Search customers" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <Form.Select className="custom-brutalist-select w-auto" aria-label="Sort customers" value={sort} onChange={(e) => setSort(e.target.value)}>
          {Object.entries(SORTS).map(([key, s]) => <option key={key} value={key}>{s.label}</option>)}
        </Form.Select>
      </div>

      <AdminTable columns={COLUMNS} loading={loading && !customers} empty={shown.length === 0} emptyText={customers?.length ? 'No customers match.' : 'No customers yet.'}>
        {shown.map((c) => (
          <tr key={c.id}>
            <td>
              <div className="fw-bold">{c.name}</div>
              <div className="small text-secondary">{c.email}</div>
            </td>
            <td className="fw-bold">{c.orderCount}</td>
            <td className="fw-bold admin-order-total">{formatPrice(c.totalSpent)}</td>
            <td className="small text-nowrap">{c.lastOrderAt ? formatOrderDate(c.lastOrderAt) : '—'}</td>
            <td>{c.is_admin ? <StatusBadge tone="primary">Admin</StatusBadge> : <span className="small text-secondary">Customer</span>}</td>
            <td className="text-end"><Button size="sm" variant="ink-outline" onClick={() => open(c.id)}>View</Button></td>
          </tr>
        ))}
      </AdminTable>

      {openId && <CustomerModal key={openId} customerId={openId} onHide={() => open(null)} onAdminChange={adminChanged} />}
    </div>
  );
};

export default AdminCustomers;
