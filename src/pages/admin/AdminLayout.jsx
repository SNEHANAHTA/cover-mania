import { Container } from 'react-bootstrap';
import { Outlet } from 'react-router-dom';
import AdminSidebar from '../../components/admin/AdminSidebar';
import useAdminGuard from '../../hooks/useAdminGuard';
import './Admin.css';

const AdminLayout = () => {
  const isAdmin = useAdminGuard();
  if (!isAdmin) return null;

  return (
    <div className="admin-shell">
      <AdminSidebar />
      <main className="admin-main">
        <Container fluid className="py-4 px-3 px-md-4">
          <Outlet />
        </Container>
      </main>
    </div>
  );
};

export default AdminLayout;
