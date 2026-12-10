import { useState } from 'react';
import { Button, Stack } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { LogOut, User as UserIcon } from 'lucide-react';
import LogoutModal from './LogoutModal';
import { logout } from '../../store/authSlice';

// Avatar, name and email, plus the logout button and its confirm dialog
export default function AccountHeader() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const user = useSelector((state) => state.auth.user);
  const [confirmingLogout, setConfirmingLogout] = useState(false);

  const handleLogout = () => {
    setConfirmingLogout(false);
    dispatch(logout());
    navigate('/');
  };

  return (
    <>
      <Stack direction="horizontal" gap={{ xs: 3, md: 4 }} className="flex-wrap mb-4 mb-md-5">
        <div className="account-avatar-lg">
          {user?.name ? user.name.charAt(0).toUpperCase() : <UserIcon size={36} />}
        </div>
        <div className="flex-grow-1 min-w-0">
          <h2 className="fw-bold mb-1 text-break">{user?.name || 'Welcome'}</h2>
          <p className="text-secondary fw-medium mb-0 text-break">{user?.email}</p>
        </div>
        {/* No variant on purpose: index.css restyles .btn-outline-dark on top of the default btn-primary */}
        <Button className="btn-outline-dark" onClick={() => setConfirmingLogout(true)}>
          <LogOut size={18} className="me-2" /> Logout
        </Button>
      </Stack>

      <LogoutModal show={confirmingLogout} onCancel={() => setConfirmingLogout(false)} onConfirm={handleLogout} />
    </>
  );
}
