import { Alert, Button, Col, Form, Row } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { Download, Factory, Search, X } from 'lucide-react';
import AdminTable from '../../components/admin/AdminTable';
import OrderRow from '../../components/admin/OrderRow';
import { ORDER_STATUSES } from '../../components/admin/orderStatus';
import useAdminOrders from '../../hooks/useAdminOrders';
import { downloadCsv, isToMake, ordersToCsv } from '../../utils/adminOrders';
import { pluralize } from '../../utils/format';

const COLUMNS = ['Order #', 'Customer', 'Items', 'Shipping To', 'Total', 'Payment', 'Status', 'Date'];

const AdminOrders = () => {
  const { orders, filtered, loading, error, changeStatus, filters, setFilter, clearFilters, filtering } = useAdminOrders();
  const toMake = orders.filter(isToMake).length;

  const exportCsv = () => {
    const stamp = new Date().toISOString().slice(0, 10);
    downloadCsv(`covermania-orders-${stamp}.csv`, ordersToCsv(filtered));
  };

  return (
    <div>
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
        <h1 className="section-title-sm fw-bold mb-0">Orders</h1>
        <div className="d-flex flex-wrap gap-2">
          <Button as={Link} to="/admin/orders/production" variant="ink-outline" className="d-inline-flex align-items-center gap-2">
            <Factory size={16} /> Production sheet{toMake > 0 && ` (${toMake})`}
          </Button>
          <Button variant="ink" className="d-inline-flex align-items-center gap-2" onClick={exportCsv} disabled={!filtered.length}>
            <Download size={16} /> Export CSV
          </Button>
        </div>
      </div>

      {error && !orders.length && <Alert variant="danger" className="fw-bold">{error}</Alert>}

      <Form className="order-card mb-3" onSubmit={(e) => e.preventDefault()} role="search" aria-label="Filter orders">
        <Row className="g-2 align-items-end">
          <Col md={12} lg={5}>
            <Form.Label htmlFor="order-search" className="small fw-bold text-uppercase">Search</Form.Label>
            <div className="position-relative">
              <Search size={16} className="admin-search-icon" aria-hidden="true" />
              <Form.Control
                id="order-search"
                className="customizer-select admin-search-input"
                placeholder="Order #, customer, phone, pincode, design…"
                value={filters.query}
                onChange={(e) => setFilter('query', e.target.value)}
              />
            </div>
          </Col>
          <Col xs={12} sm={4} lg={3}>
            <Form.Label htmlFor="order-status" className="small fw-bold text-uppercase">Status</Form.Label>
            <Form.Select id="order-status" className="custom-brutalist-select" value={filters.status} onChange={(e) => setFilter('status', e.target.value)}>
              <option value="">All statuses</option>
              {ORDER_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </Form.Select>
          </Col>
          <Col xs={6} sm={4} lg={2}>
            <Form.Label htmlFor="order-from" className="small fw-bold text-uppercase">From</Form.Label>
            <Form.Control id="order-from" type="date" className="customizer-select" value={filters.from} max={filters.to || undefined} onChange={(e) => setFilter('from', e.target.value)} />
          </Col>
          <Col xs={6} sm={4} lg={2}>
            <Form.Label htmlFor="order-to" className="small fw-bold text-uppercase">To</Form.Label>
            <Form.Control id="order-to" type="date" className="customizer-select" value={filters.to} min={filters.from || undefined} onChange={(e) => setFilter('to', e.target.value)} />
          </Col>
        </Row>
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mt-3 small fw-bold">
          <span aria-live="polite">
            {filtering ? `${pluralize(filtered.length, 'order')} of ${orders.length}` : pluralize(orders.length, 'order')}
          </span>
          {filtering && (
            <Button size="sm" variant="ink-outline" className="d-inline-flex align-items-center gap-1" onClick={clearFilters}>
              <X size={14} /> Clear filters
            </Button>
          )}
        </div>
      </Form>

      <AdminTable
        columns={COLUMNS}
        loading={loading && !orders.length}
        empty={filtered.length === 0}
        emptyText={orders.length ? 'No orders match these filters.' : 'No orders yet.'}
      >
        {filtered.map((order) => (
          <OrderRow key={order.id} order={order} onStatusChange={changeStatus} />
        ))}
      </AdminTable>
    </div>
  );
};

export default AdminOrders;
