import { useEffect } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';

// Keeps the admin panel to admins. Logged-out visitors go to /account (which returns them here after
// login) and signed-in non-admins go home. Returns false until the user is known to be an admin.
export default function useAdminGuard() {
  const navigate = useNavigate();
  const token = useSelector((state) => state.auth.token);
  const user = useSelector((state) => state.auth.user);

  useEffect(() => {
    if (!token) {
      navigate('/account', { replace: true, state: { from: '/admin' } });
    } else if (user && !user.is_admin) {
      navigate('/');
    }
  }, [token, user, navigate]);

  return Boolean(user?.is_admin);
}
