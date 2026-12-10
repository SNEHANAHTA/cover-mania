import { useState } from 'react';
import { Alert, Button, Col, Form, Row } from 'react-bootstrap';
import RankedBars from '../../components/admin/RankedBars';
import RevenueChart from '../../components/admin/RevenueChart';
import { periodLabel } from '../../utils/adminOrders';
import { useAdminResource } from '../../hooks/useAdminApi';
import { phoneLabel } from '../../utils/shopFilters';
import { formatPrice } from '../../utils/format';

const RANGES = [
  { days: 7, label: 'Last 7 days', group: 'day' },
  { days: 30, label: 'Last 30 days', group: 'day' },
  { days: 90, label: 'Last 90 days', group: 'week' },
  { days: 365, label: 'Last 12 months', group: 'month' },
  { days: 0, label: 'All time', group: 'month' },
];

const rupees = (n) => formatPrice(n).replace('.00', '');

const Tile = ({ label, value, hero }) => (
  <div className={`order-card h-100 admin-kpi${hero ? ' is-hero' : ''}`}>
    <div className="small fw-bold text-secondary">{label}</div>
    <div className="admin-kpi-value">{value}</div>
  </div>
);

// Sales over a chosen period: paid orders that weren't cancelled
const AdminReports = () => {
  const [days, setDays] = useState(30);
  const [group, setGroup] = useState('day');
  const [showTable, setShowTable] = useState(false);
  const { data, loading, error } = useAdminResource(`/reports?days=${days}&group=${group}`);

  const pickRange = (range) => {
    setDays(range.days);
    setGroup(range.group);
  };

  const t = data?.totals;

  return (
    <div>
      <h1 className="section-title-sm fw-bold mb-3">Reports</h1>

      {/* One row of filters above everything they scope */}
      <div className="d-flex flex-wrap align-items-center gap-2 mb-4" role="group" aria-label="Report period">
        {RANGES.map((r) => (
          <Button key={r.days} size="sm" variant="chip" active={days === r.days} aria-pressed={days === r.days} onClick={() => pickRange(r)}>
            {r.label}
          </Button>
        ))}
        <Form.Select size="sm" className="custom-brutalist-select w-auto ms-sm-2" aria-label="Group by" value={group} onChange={(e) => setGroup(e.target.value)}>
          <option value="day">By day</option>
          <option value="week">By week</option>
          <option value="month">By month</option>
        </Form.Select>
      </div>

      {error && <Alert variant="danger" className="fw-bold">{error}</Alert>}
      {!data && loading && <p className="fw-bold">Loading…</p>}

      {data && (
        // While a new period loads, the old figures stay at reduced opacity
        <div className={loading ? 'admin-refetching' : undefined} aria-busy={loading}>
          <Row className="g-3 mb-3">
            <Col xs={12} lg={4}><Tile hero label="Revenue" value={rupees(t.revenue)} /></Col>
            <Col xs={6} md={4} lg={2}><Tile label="Orders" value={t.orders.toLocaleString('en-IN')} /></Col>
            <Col xs={6} md={4} lg={2}><Tile label="Average order" value={rupees(t.averageOrder)} /></Col>
            <Col xs={6} md={4} lg={2}><Tile label="Covers sold" value={t.units.toLocaleString('en-IN')} /></Col>
            <Col xs={6} md={6} lg={2}><Tile label="Coupon discounts" value={rupees(t.discounts)} /></Col>
          </Row>
          <p className="small text-secondary fw-bold">
            Paid orders that weren&apos;t cancelled; revenue includes shipping. {t.customers} {t.customers === 1 ? 'customer' : 'customers'} ordered in this period.
          </p>

          <section className="order-card mb-3">
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
              <h2 className="h6 fw-bold text-uppercase mb-0">Revenue by {data.group}</h2>
              <Button size="sm" variant="ink-outline" onClick={() => setShowTable((v) => !v)} aria-expanded={showTable}>
                {showTable ? 'Show chart' : 'Show as table'}
              </Button>
            </div>
            {showTable ? (
              <div className="admin-table-card">
                <table className="table admin-table mb-0">
                  <thead><tr><th>{data.group === 'week' ? 'Week' : data.group === 'month' ? 'Month' : 'Day'}</th><th className="text-end">Revenue</th><th className="text-end">Orders</th></tr></thead>
                  <tbody>
                    {[...data.series].reverse().map((p) => (
                      <tr key={p.period}>
                        <td>{periodLabel(p.period, data.group, true)}</td>
                        <td className="text-end admin-tabular">{formatPrice(p.revenue)}</td>
                        <td className="text-end admin-tabular">{p.orders}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : data.series.length ? (
              <RevenueChart series={data.series} group={data.group} />
            ) : (
              <p className="small text-secondary mb-0">No sales yet.</p>
            )}
          </section>

          <Row className="g-3">
            <Col lg={6}>
              <RankedBars
                title="Best-selling designs"
                rows={data.topProducts.map((p) => ({ key: p.id || p.title, label: p.title, image: p.image, units: p.units, revenue: p.revenue }))}
              />
            </Col>
            <Col lg={6}>
              <RankedBars
                title="Most-ordered phones"
                rows={data.topModels.map((m) => ({ key: `${m.brand}|${m.model}`, label: phoneLabel(m.brand, m.model), units: m.units, revenue: m.revenue }))}
              />
            </Col>
            <Col lg={6}>
              <RankedBars
                title="Cover types"
                rows={data.coverTypes.map((c) => ({ key: c.coverType, label: c.coverType, units: c.units, revenue: c.revenue }))}
              />
            </Col>
            <Col lg={6}>
              <RankedBars
                title="Sales by category"
                rows={data.categories.map((c) => ({ key: c.name, label: c.name, units: c.units, revenue: c.revenue }))}
              />
            </Col>
          </Row>
          <p className="small text-secondary mt-3 mb-0">
            Bars count covers sold; the amount beside each is what those covers sold for before coupons and shipping.
            A design in several categories counts in each of them.
          </p>
        </div>
      )}
    </div>
  );
};

export default AdminReports;
