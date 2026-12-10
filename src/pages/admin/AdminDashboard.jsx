import { Col, Row } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { ClipboardList, Factory, IndianRupee, Mail, Package, Star, Users } from 'lucide-react';
import OrdersByStatus from '../../components/admin/OrdersByStatus';
import StatCard from '../../components/admin/StatCard';
import useAdminStats from '../../hooks/useAdminStats';
import { formatPrice } from '../../utils/format';

const STAT_CARDS = [
  { label: 'Revenue', tone: 'primary', icon: <IndianRupee size={20} />, value: (stats) => formatPrice(stats.revenue), to: '/admin/reports' },
  { label: 'Orders', tone: 'accent', icon: <ClipboardList size={20} />, value: (stats) => stats.orderCount, to: '/admin/orders' },
  { label: 'Products', tone: 'secondary', icon: <Package size={20} />, value: (stats) => stats.productCount, to: '/admin/products' },
  { label: 'Customers', tone: 'green', icon: <Users size={20} />, value: (stats) => stats.userCount, to: '/admin/customers' },
];

// Things waiting for the admin, each linking to where it's dealt with
const TODO_CARDS = [
  { label: 'Orders to ship', tone: 'accent', icon: <Factory size={20} />, value: (s) => s.byStatus?.Processing || 0, to: '/admin/orders/production' },
  { label: 'Reviews waiting', tone: 'primary', icon: <Star size={20} />, value: (s) => s.pendingReviews, to: '/admin/reviews' },
  { label: 'Unread messages', tone: 'secondary', icon: <Mail size={20} />, value: (s) => s.unreadMessages, to: '/admin/messages' },
];

const CardGrid = ({ cards, stats, lg }) => (
  <Row className="g-3 mb-4">
    {cards.map((card) => (
      <Col key={card.label} sm={6} lg={lg}>
        <Link to={card.to} className="admin-card-link">
          <StatCard icon={card.icon} tone={card.tone} label={card.label} value={card.value(stats)} />
        </Link>
      </Col>
    ))}
  </Row>
);

const AdminDashboard = () => {
  const { stats, loading } = useAdminStats();

  // Stats from an earlier visit stay on screen while they refresh
  let content = null;
  if (loading && !stats) {
    content = <p className="fw-bold">Loading stats...</p>;
  } else if (stats) {
    content = (
      <>
        <CardGrid cards={STAT_CARDS} stats={stats} lg={3} />
        <h2 className="h6 fw-bold text-uppercase mb-3">Waiting for you</h2>
        <CardGrid cards={TODO_CARDS} stats={stats} lg={4} />
        <OrdersByStatus counts={stats.byStatus} />
      </>
    );
  }

  return (
    <div>
      <h1 className="section-title-sm fw-bold mb-4">Dashboard</h1>
      {content}
    </div>
  );
};

export default AdminDashboard;
