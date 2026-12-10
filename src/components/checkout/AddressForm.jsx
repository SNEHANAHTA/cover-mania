import { Button, Col, Form, Row } from 'react-bootstrap';
import { MapPin } from 'lucide-react';

// In display order; `col` is the field's Bootstrap column width
const FIELDS = [
  { name: 'full_name', label: 'Full Name', col: { md: 6 }, required: true },
  { name: 'phone', label: 'Phone Number', col: { md: 6 }, type: 'tel', required: true },
  { name: 'line1', label: 'Address Line 1', col: { xs: 12 }, placeholder: 'House no., street, area', required: true },
  { name: 'line2', label: 'Address Line 2', col: { xs: 12 }, placeholder: 'Landmark, apartment, etc. (optional)' },
  { name: 'city', label: 'City', col: { md: 5 }, required: true },
  { name: 'state', label: 'State', col: { md: 4 }, required: true },
  { name: 'pincode', label: 'Pincode', col: { md: 3 }, required: true },
];

// New / edit address form. onChange(field, value); onCancel is only offered when there are saved addresses to go back to.
export default function AddressForm({ form, editing, saving, onChange, onSubmit, onCancel }) {
  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit();
  };

  return (
    <div className="order-card">
      <h5 className="fw-bold text-uppercase mb-3 d-flex align-items-center gap-2">
        <MapPin size={18} /> {editing ? 'Edit Address' : 'New Address'}
      </h5>
      <Form onSubmit={handleSubmit}>
        <Row className="g-3">
          {FIELDS.map((field) => (
            <Col key={field.name} {...field.col}>
              <Form.Group>
                {/* one string: a separate " *" text node kerns a fraction of a pixel differently */}
                <Form.Label className="fw-bold small text-uppercase">{`${field.label}${field.required ? ' *' : ''}`}</Form.Label>
                <Form.Control
                  type={field.type}
                  className="customizer-select"
                  placeholder={field.placeholder}
                  value={form[field.name]}
                  onChange={(e) => onChange(field.name, e.target.value)}
                  required={field.required}
                />
              </Form.Group>
            </Col>
          ))}
          <Col xs={12}>
            <Form.Check
              type="checkbox"
              id="save-default"
              label="Save as default address"
              className="fw-bold"
              checked={form.is_default}
              onChange={(e) => onChange('is_default', e.target.checked)}
            />
          </Col>
        </Row>

        {onCancel && (
          <Button variant="link" className="px-0 mt-3 fw-bold text-dark" onClick={onCancel}>
            &larr; {editing ? 'Cancel' : 'Use a saved address instead'}
          </Button>
        )}

        <div className="d-grid mt-4">
          <Button type="submit" className="btn-primary-custom" size="lg" disabled={saving}>
            {saving ? 'Saving...' : editing ? 'Save Changes' : 'Continue to Payment'}
          </Button>
        </div>
      </Form>
    </div>
  );
}
