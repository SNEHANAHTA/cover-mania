import { useMemo, useState } from 'react';
import { Button, Col, Form, Row } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { ArrowLeft, Printer } from 'lucide-react';
import AdminTable from '../../components/admin/AdminTable';
import PrintArea from '../../components/admin/PrintArea';
import useAdminOrders from '../../hooks/useAdminOrders';
import { formatOrderDate, isToMake, itemPhone } from '../../utils/adminOrders';
import { pluralize } from '../../utils/format';

import ProductImage from '../../components/ProductImage';
const COLUMNS = ['Order #', 'Design', 'Phone', 'Cover', 'Qty', 'Ship to', 'Ordered'];

const SORTS = {
  cover: { label: 'Cover type, then phone', compare: (a, b) => a.coverType.localeCompare(b.coverType) || a.phone.localeCompare(b.phone) },
  phone: { label: 'Phone, then cover type', compare: (a, b) => a.phone.localeCompare(b.phone) || a.coverType.localeCompare(b.coverType) },
  order: { label: 'Oldest order first', compare: (a, b) => new Date(a.order.created_at) - new Date(b.order.created_at) },
};

// Totals by key, biggest first: [[key, quantity], ...]
const countBy = (lines, key) => [...lines.reduce((map, line) => map.set(line[key], (map.get(line[key]) || 0) + line.quantity), new Map())]
  .sort((a, b) => b[1] - a[1]);

// Every cover still to make (paid orders in Processing), one line per order item, sorted for batching
const AdminProductionSheet = () => {
  const { orders, loading } = useAdminOrders();
  const [sort, setSort] = useState('cover');

  const lines = useMemo(() => orders.filter(isToMake)
    .flatMap((order) => order.items.map((item) => ({
      key: `${order.id}-${item.id}`,
      order,
      item,
      phone: itemPhone(item) || '—',
      coverType: item.coverType || '—',
      quantity: Number(item.quantity) || 1,
    })))
    .sort(SORTS[sort].compare), [orders, sort]);

  const total = lines.reduce((sum, l) => sum + l.quantity, 0);
  const byType = countBy(lines, 'coverType');
  const byPhone = countBy(lines, 'phone');
  const orderCount = new Set(lines.map((l) => l.order.id)).size;

  return (
    <div>
      <Link to="/admin/orders" className="admin-back-link"><ArrowLeft size={16} /> All orders</Link>
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 my-3">
        <div>
          <h1 className="section-title-sm fw-bold mb-1">Production sheet</h1>
          <p className="small text-secondary fw-bold mb-0">
            Paid orders still in Processing: {pluralize(total, 'cover')} from {pluralize(orderCount, 'order')}.
          </p>
        </div>
        <div className="d-flex flex-wrap align-items-center gap-2">
          <Form.Select size="sm" className="custom-brutalist-select admin-sort-select w-auto" aria-label="Sort by" value={sort} onChange={(e) => setSort(e.target.value)}>
            {Object.entries(SORTS).map(([key, s]) => <option key={key} value={key}>{s.label}</option>)}
          </Form.Select>
          <Button variant="ink" className="d-inline-flex align-items-center gap-2" onClick={() => window.print()} disabled={!lines.length}>
            <Printer size={16} /> Print
          </Button>
        </div>
      </div>

      {lines.length > 0 && (
        <Row className="g-3 mb-3">
          <Col md={5} lg={4}>
            <div className="order-card h-100">
              <h2 className="h6 fw-bold text-uppercase mb-3">By cover type</h2>
              <ul className="list-unstyled mb-0 admin-count-list">
                {byType.map(([type, qty]) => <li key={type}><span>{type}</span><strong>{qty}</strong></li>)}
              </ul>
            </div>
          </Col>
          <Col md={7} lg={8}>
            <div className="order-card h-100">
              <h2 className="h6 fw-bold text-uppercase mb-3">By phone</h2>
              <ul className="list-unstyled mb-0 admin-count-list is-columns">
                {byPhone.map(([phone, qty]) => <li key={phone}><span>{phone}</span><strong>{qty}</strong></li>)}
              </ul>
            </div>
          </Col>
        </Row>
      )}

      <AdminTable columns={COLUMNS} loading={loading && !orders.length} empty={!lines.length} emptyText="Nothing to make right now: every paid order has shipped.">
        {lines.map(({ key, order, item, phone, coverType, quantity }) => (
          <tr key={key}>
            <td className="fw-bold"><Link to={`/admin/orders/${order.id}`} className="text-reset">{order.order_number}</Link></td>
            <td>
              <div className="d-flex align-items-center gap-2">
                {item.image && <ProductImage src={item.image} size="thumb" className="admin-product-thumb" />}
                <span className="fw-bold small">{item.title}</span>
              </div>
            </td>
            <td className="fw-bold">{phone}</td>
            <td>{coverType}</td>
            <td className="fw-bold fs-5">{quantity}</td>
            <td className="small">{order.ship_name}<div className="text-secondary">{order.ship_city}</div></td>
            <td className="small text-secondary text-nowrap">{formatOrderDate(order.created_at)}</td>
          </tr>
        ))}
      </AdminTable>

      <PrintArea>
        <section className="production-print">
          <h1>Production sheet · {formatOrderDate(new Date())}</h1>
          <p>{pluralize(total, 'cover')} from {pluralize(orderCount, 'order')} · {byType.map(([t, q]) => `${t}: ${q}`).join(' · ')}</p>
          <table>
            <thead><tr><th>✓</th><th>Order</th><th>Design</th><th>Phone</th><th>Cover</th><th>Qty</th></tr></thead>
            <tbody>
              {lines.map(({ key, order, item, phone, coverType, quantity }) => (
                <tr key={key}>
                  <td><span className="packing-slip-box" /></td>
                  <td>{order.order_number}</td>
                  <td>{item.title}</td>
                  <td>{phone}</td>
                  <td>{coverType}</td>
                  <td>{quantity}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </PrintArea>
    </div>
  );
};

export default AdminProductionSheet;
