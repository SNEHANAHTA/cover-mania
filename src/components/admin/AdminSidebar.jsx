import { useEffect } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  ArrowLeft, BarChart3, ClipboardList, LayoutDashboard, Mail, Package, Settings, Smartphone, Star, Tags, TicketPercent, Users,
} from 'lucide-react';
import { fetchAdminStats } from '../../store/adminSlice';

// `count` picks a number from the dashboard stats to show as a badge (things waiting for the admin)
const NAV_GROUPS = [
  {
    items: [
      { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
      { to: '/admin/reports', label: 'Reports', icon: BarChart3 },
    ],
  },
  {
    title: 'Sales',
    items: [
      { to: '/admin/orders', label: 'Orders', icon: ClipboardList, count: (s) => s.byStatus?.Processing, countLabel: 'to ship' },
      { to: '/admin/customers', label: 'Customers', icon: Users },
      { to: '/admin/coupons', label: 'Coupons', icon: TicketPercent },
    ],
  },
  {
    title: 'Catalogue',
    items: [
      { to: '/admin/products', label: 'Products', icon: Package },
      { to: '/admin/categories', label: 'Categories', icon: Tags },
      { to: '/admin/phone-models', label: 'Phone Models', icon: Smartphone },
    ],
  },
  {
    title: 'Customers say',
    items: [
      { to: '/admin/reviews', label: 'Reviews', icon: Star, count: (s) => s.pendingReviews, countLabel: 'waiting' },
      { to: '/admin/messages', label: 'Messages', icon: Mail, count: (s) => s.unreadMessages, countLabel: 'unread' },
    ],
  },
  {
    title: 'Store',
    items: [{ to: '/admin/settings', label: 'Settings', icon: Settings }],
  },
];

// Admin navigation. NavLink adds the `active` class to the current page's link.
// The badges refresh whenever the admin moves to another page.
export default function AdminSidebar() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { pathname } = useLocation();
  const stats = useSelector((state) => state.admin.stats);

  useEffect(() => {
    dispatch(fetchAdminStats());
  }, [dispatch, pathname]);

  return (
    <aside className="admin-sidebar">
      <div className="admin-sidebar-brand">
        <img src="/logo.png" alt="CoverMania" className="admin-sidebar-logo" />
        <span className="fw-bold text-uppercase">Admin</span>
      </div>
      <nav className="admin-nav" aria-label="Admin">
        {NAV_GROUPS.map((group, gi) => (
          <div key={group.title || gi} className="admin-nav-group">
            {group.title && <div className="admin-nav-title">{group.title}</div>}
            {group.items.map((item) => {
              const Icon = item.icon;
              const count = stats && item.count ? item.count(stats) || 0 : 0;
              return (
                <NavLink key={item.to} to={item.to} end={item.end} className="admin-nav-link">
                  <Icon size={18} aria-hidden="true" /> {item.label}
                  {count > 0 && (
                    <span className="admin-nav-count" aria-label={`${count} ${item.countLabel}`}>{count}</span>
                  )}
                </NavLink>
              );
            })}
          </div>
        ))}
      </nav>
      <button type="button" className="admin-nav-link mt-auto" onClick={() => navigate('/')}>
        <ArrowLeft size={18} /> Back to Store
      </button>
    </aside>
  );
}
