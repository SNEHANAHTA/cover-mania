import { useRef, useState } from 'react';
import { Button, Col, Form, Row } from 'react-bootstrap';
import { Plus } from 'lucide-react';
import { coverTypes } from '../../utils/mockData';
import { coverTypeName, coverTypeSlug } from '../../utils/shopFilters';

// "Add a phone model" card. The brand box suggests the existing brands; typing a new name adds a brand.
// After a save the brand and cover types stay filled in, so several models of one brand go in quickly.
// `onAdd({ brand, name, coverTypes })` resolves to the saved model, or null if it failed.
export default function PhoneModelForm({ brands, onAdd }) {
  const [brand, setBrand] = useState('');
  const [name, setName] = useState('');
  const [types, setTypes] = useState(coverTypes);
  const [saving, setSaving] = useState(false);
  const [added, setAdded] = useState('');
  const nameRef = useRef(null);

  // Ticks or unticks a cover type, keeping the store's order
  const toggleType = (type) => setTypes((prev) =>
    coverTypes.filter((t) => (t === type ? !prev.includes(t) : prev.includes(t))));

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    const model = await onAdd({ brand, name, coverTypes: types });
    setSaving(false);
    setAdded(model ? `${model.brand} ${model.name}` : '');
    if (model) {
      setName('');
      nameRef.current?.focus();
    }
  };

  return (
    <Form onSubmit={submit} className="order-card mb-4">
      <h2 className="h6 fw-bold text-uppercase mb-3">Add a phone model</h2>
      <Row className="g-3 align-items-end">
        <Col md={6} lg={3}>
          <Form.Group controlId="new-model-brand">
            <Form.Label className="fw-bold small text-uppercase">Brand</Form.Label>
            <Form.Control
              className="customizer-select"
              list="phone-brand-options"
              placeholder="e.g. Apple"
              autoComplete="off"
              value={brand}
              onChange={(e) => setBrand(e.target.value)}
              required
            />
            <datalist id="phone-brand-options">
              {brands.map((b) => <option key={b} value={b} />)}
            </datalist>
          </Form.Group>
        </Col>
        <Col md={6} lg={3}>
          <Form.Group controlId="new-model-name">
            <Form.Label className="fw-bold small text-uppercase">Model</Form.Label>
            <Form.Control
              ref={nameRef}
              className="customizer-select"
              placeholder="e.g. iPhone 17"
              autoComplete="off"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </Form.Group>
        </Col>
        <Col lg>
          <fieldset>
            <legend className="form-label fw-bold small text-uppercase float-none mb-2">Can be made in</legend>
            {coverTypes.map((type) => (
              <Form.Check
                key={type}
                inline
                type="checkbox"
                id={`new-model-${coverTypeSlug(type)}`}
                label={coverTypeName(type)}
                className="fw-semibold"
                checked={types.includes(type)}
                onChange={() => toggleType(type)}
              />
            ))}
          </fieldset>
        </Col>
        <Col xs={12} lg="auto">
          <Button type="submit" className="btn-primary-custom d-inline-flex align-items-center gap-2" disabled={saving || types.length === 0}>
            <Plus size={18} /> {saving ? 'Adding...' : 'Add model'}
          </Button>
        </Col>
      </Row>
      <p className="small mb-0 mt-2" aria-live="polite">
        {types.length === 0 && <span className="text-danger fw-semibold">Tick at least one cover type.</span>}
        {types.length > 0 && added && <span className="text-success fw-semibold">Added {added}.</span>}
      </p>
    </Form>
  );
}
