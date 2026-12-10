import { Alert, Button, Form } from 'react-bootstrap';
import useAccountProfile from '../../hooks/useAccountProfile';

function ProfileField({ id, label, className = 'mb-3', ...inputProps }) {
  return (
    <Form.Group className={className} controlId={id}>
      <Form.Label className="account-form-label fw-bold text-uppercase">{label}</Form.Label>
      <Form.Control className="customizer-select" {...inputProps} />
    </Form.Group>
  );
}

// "Profile Settings" tab: change name, email or password
export default function ProfileSettings() {
  const { name, setName, email, setEmail, password, setPassword, save, saving, saved, error } = useAccountProfile();

  return (
    <div className="account-profile-card bg-white border border-dark border-3 rounded p-3 p-md-4 mt-3 brut-shadow">
      {saved && <Alert variant="success" className="fw-bold">Profile updated successfully!</Alert>}
      {error && <Alert variant="danger" className="fw-bold">{error}</Alert>}
      <Form onSubmit={save}>
        <ProfileField id="profile-name" label="Name" value={name} onChange={(e) => setName(e.target.value)} required />
        <ProfileField id="profile-email" label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <ProfileField
          id="profile-password"
          label="New Password"
          className="mb-4"
          type="password"
          placeholder="Leave blank to keep current password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <Button type="submit" className="btn-primary-custom" disabled={saving}>
          {saving ? 'Saving...' : 'Save Changes'}
        </Button>
      </Form>
    </div>
  );
}
