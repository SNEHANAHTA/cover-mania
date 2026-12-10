import { Container, Tab, Tabs } from 'react-bootstrap';
import { Package, User as UserIcon } from 'lucide-react';
import AccountHeader from './AccountHeader';
import OrderList from './OrderList';
import ProfileSettings from './ProfileSettings';

// Logged-in view. Each part reads its own store data, so e.g. opening the logout
// dialog or typing in the profile form doesn't re-render the order list.
export default function AccountDashboard() {
  return (
    <div className="account-page">
      <Container className="py-4 py-md-5">
        <AccountHeader />

        <Tabs defaultActiveKey="orders" className="account-tabs mb-4">
          <Tab eventKey="orders" title={<><Package size={16} className="me-2" />My Orders</>}>
            <OrderList />
          </Tab>
          <Tab eventKey="profile" title={<><UserIcon size={16} className="me-2" />Profile Settings</>}>
            <ProfileSettings />
          </Tab>
        </Tabs>
      </Container>
    </div>
  );
}
