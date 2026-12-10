import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { UserPlus } from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { registerUser, clearAuthError } from '../store/authSlice';
import GoogleSignInButton from '../components/GoogleSignInButton';
import { AuthLayout, AuthField, PasswordField } from '../components/auth/AuthLayout';

const Register = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { loading, error, user } = useSelector(state => state.auth);

  useEffect(() => { dispatch(clearAuthError()); }, [dispatch]);

  useEffect(() => {
    if (user) navigate('/');
  }, [user, navigate]);

  const handleSubmit = (e) => {
    e.preventDefault();
    dispatch(registerUser({ name, email, password }));
  };

  return (
    <AuthLayout
      tone="yellow"
      aside
      asideTitle="Join the CoverMania crew."
      asideText="Create an account to check out faster, keep track of your orders and save the designs you love."
      title="Create Account"
      subtitle="Join the CoverMania community"
    >
      {error && <div className="auth-alert" role="alert">{error}</div>}

      <form onSubmit={handleSubmit}>
        <AuthField
          id="register-name"
          label="Full name *"
          type="text"
          placeholder="Enter your full name"
          autoComplete="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
        <AuthField
          id="register-email"
          label="Email address *"
          type="email"
          placeholder="Enter your email"
          autoComplete="email"
          inputMode="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <PasswordField
          id="register-password"
          label="Password *"
          placeholder="Create a password"
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />

        <p className="auth-note">
          Your personal data will be used to support your experience throughout this website, to manage access to your
          account, and for other purposes described in our <Link to="/terms">privacy policy</Link>.
        </p>

        <button type="submit" className="auth-submit" disabled={loading}>
          {loading ? 'Creating account…' : <><UserPlus size={19} /> Register</>}
        </button>
      </form>

      <GoogleSignInButton text="signup_with" />

      <div className="auth-footer">
        Already have an account? <Link to="/account" className="auth-link">Log in here</Link>
      </div>
    </AuthLayout>
  );
};

export default Register;
