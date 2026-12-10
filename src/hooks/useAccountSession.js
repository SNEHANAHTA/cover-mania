import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useLocation } from 'react-router-dom';
import { clearAuthError } from '../store/authSlice';
import { fetchOrders } from '../store/ordersSlice';

// Only same-site paths are accepted as a return address ("//evil.com" is another site)
const safeReturnPath = (from) =>
  typeof from === 'string' && from.startsWith('/') && !from.startsWith('//') ? from : '/';

// The Account page doubles as the login page. Returns whether someone is logged in, and
// `redirectTo` once they log in from the form shown here (email or Google): back to the page
// that asked for a login (e.g. checkout passes `state.from`), otherwise home.
// Someone who arrives already logged in stays on the dashboard.
export default function useAccountSession() {
  const dispatch = useDispatch();
  const location = useLocation();
  const token = useSelector((state) => state.auth.token);

  // Don't carry a failed-login message over from another page
  useEffect(() => { dispatch(clearAuthError()); }, [dispatch]);

  // Also fires right after a login here, before the redirect
  useEffect(() => {
    if (token) dispatch(fetchOrders());
  }, [token, dispatch]);

  // Remembers that the login form was shown on this visit, so it survives the token arriving.
  // Updated during render (React's pattern for state that follows other state), not in an effect.
  const [loginFormShown, setLoginFormShown] = useState(!token);
  if (!token && !loginFormShown) setLoginFormShown(true);

  return {
    loggedIn: Boolean(token),
    redirectTo: token && loginFormShown ? safeReturnPath(location.state?.from) : null,
  };
}
