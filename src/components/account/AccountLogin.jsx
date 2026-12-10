import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { LogIn } from 'lucide-react';
import { loginUser } from '../../store/authSlice';
import GoogleSignInButton from '../GoogleSignInButton';
import { AuthLayout, AuthField, PasswordField } from '../auth/AuthLayout';

// Logged-out view: email/password login plus Google sign-in
export default function AccountLogin() {
  const dispatch = useDispatch();
  const loading = useSelector((state) => state.auth.loading);
  const error = useSelector((state) => state.auth.error);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    dispatch(loginUser({ email, password }));
  };

  return (
    <AuthLayout
      tone="teal"
      aside
      asideTitle="Cases that match your vibe."
      asideText="Log in to check out faster, track your orders and pick up right where you left off."
      title="Welcome Back"
      subtitle="Login to your account"
    >
      {error && <div className="auth-alert" role="alert">{error}</div>}

      <form onSubmit={handleSubmit}>
        <AuthField
          id="login-email"
          label="Username or email *"
          type="text"
          placeholder="Enter your email"
          autoComplete="username"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <PasswordField
          id="login-password"
          label="Password *"
          placeholder="Enter your password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />

        <div className="auth-row">
          <label className="auth-check" htmlFor="remember-me">
            <input type="checkbox" id="remember-me" /> Remember me
          </label>
          <Link to="/forgot-password" className="auth-link">Lost password?</Link>
        </div>

        <button type="submit" className="auth-submit" disabled={loading}>
          {loading ? 'Logging in…' : <><LogIn size={19} /> Log In</>}
        </button>
      </form>

      <GoogleSignInButton text="signin_with" />

      <div className="auth-footer">
        Don&apos;t have an account? <Link to="/register" className="auth-link">Register here</Link>
      </div>
    </AuthLayout>
  );
}
