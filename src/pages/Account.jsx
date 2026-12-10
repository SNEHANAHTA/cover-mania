import { Navigate } from 'react-router-dom';
import AccountDashboard from '../components/account/AccountDashboard';
import AccountLogin from '../components/account/AccountLogin';
import useAccountSession from '../hooks/useAccountSession';
import './Account.css';

// Logged out: the login form. Logged in: orders and profile settings.
const Account = () => {
  const { loggedIn, redirectTo } = useAccountSession();

  if (redirectTo) return <Navigate to={redirectTo} replace />;
  return loggedIn ? <AccountDashboard /> : <AccountLogin />;
};

export default Account;
