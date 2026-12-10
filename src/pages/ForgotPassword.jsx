import { Link } from 'react-router-dom';
import { KeyRound, ArrowLeft } from 'lucide-react';
import { AuthLayout, AuthField } from '../components/auth/AuthLayout';

const ForgotPassword = () => {
  return (
    <AuthLayout
      tone="pink"
      icon={<KeyRound size={28} />}
      title="Lost Password"
      subtitle="Recover your account access"
    >
      <p className="auth-note text-center">
        Lost your password? Please enter your username or email address. You will receive a link to create a new
        password via email.
      </p>

      <form onSubmit={(e) => e.preventDefault()}>
        <AuthField
          id="recovery-email"
          label="Username or email *"
          type="text"
          placeholder="Enter your email"
          autoComplete="email"
          required
        />
        <button type="submit" className="auth-submit">Reset Password</button>
      </form>

      <div className="auth-footer">
        <Link to="/account" className="auth-back"><ArrowLeft size={18} /> Back to Login</Link>
      </div>
    </AuthLayout>
  );
};

export default ForgotPassword;
