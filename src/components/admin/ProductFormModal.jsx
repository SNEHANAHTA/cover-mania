import { Alert, Button, Col, Form, Modal, Row } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { Check, Plus, X } from 'lucide-react';
import ProductPhotos from './ProductPhotos';
import RichTextEditor from './RichTextEditor';
import TagInput from './TagInput';
import { coverTypes } from '../../utils/mockData';
import { coverTypeName } from '../../utils/shopFilters';
import { pluralize } from '../../utils/format';

// Add / Edit product modal. Its state lives in useAdminProductForm; onChange(name, value) sets a field
// (value can be a function of the previous value). `categories` are the ones to choose from;
// `storePrices` are the Settings prices, shown where the product has no price of its own.
// `tagSuggestions` are tags other products use, offered while typing one. `skuTakenBy` is the title of
// another product with the SKU typed (it can't be saved then).
export default function ProductFormModal({ show, isEditing, values, categories, storePrices, tagSuggestions, skuTakenBy, saving, error, onChange, onSubmit, onHide }) {
  const toggleCategory = (id) => onChange(
    'categoryIds',
    values.categoryIds.includes(id) ? values.categoryIds.filter((c) => c !== id) : [...values.categoryIds, id],
  );
  const setSpec = (index, field, value) => onChange('specs', (specs) => specs.map((s, i) => (i === index ? { ...s, [field]: value } : s)));
  const text = (name) => ({ value: values[name], onChange: (e) => onChange(name, e.target.value) });

  return (
    <Modal show={show} onHide={onHide} centered size="lg" scrollable>
      <Modal.Header closeButton>
        <Modal.Title className="fw-bold">{isEditing ? 'Edit Product' : 'Add Product'}</Modal.Title>
      </Modal.Header>
      <Form onSubmit={onSubmit} className="d-flex flex-column overflow-hidden">
        <Modal.Body>
          {error && <Alert variant="danger" className="fw-bold">{error}</Alert>}
          <Row className="g-3 mb-3">
            <Col md={8}>
              <Form.Group controlId="product-title">
                <Form.Label className="fw-bold small text-uppercase">Title *</Form.Label>
                <Form.Control className="customizer-select" required maxLength={255} {...text('title')} />
              </Form.Group>
            </Col>
            <Col md={4}>
              <Form.Group controlId="product-sku">
                <Form.Label className="fw-bold small text-uppercase">SKU *</Form.Label>
                <Form.Control className="customizer-select" required maxLength={100} isInvalid={Boolean(skuTakenBy)} {...text('sku')} />
                <Form.Control.Feedback type="invalid">Already used by {skuTakenBy}</Form.Control.Feedback>
                {!isEditing && !skuTakenBy && <Form.Text>The next number in line, filled in for you.</Form.Text>}
              </Form.Group>
            </Col>
          </Row>

          <ProductPhotos images={values.images} title={values.title} onChange={(update) => onChange('images', update)} />

          <Form.Group className="mb-3" controlId="product-short">
            <Form.Label className="fw-bold small text-uppercase">Short description</Form.Label>
            <Form.Control
              as="textarea"
              rows={2}
              className="customizer-select"
              maxLength={2000}
              placeholder="One or two sentences under the price on the product page"
              {...text('shortDescription')}
            />
          </Form.Group>

          <div className="mb-3">
            <div id="product-description-label" className="form-label fw-bold small text-uppercase">Long description</div>
            <RichTextEditor
              id="product-description"
              labelledBy="product-description-label"
              describedBy="product-description-help"
              placeholder="The full story of this design, shown in the Description tab of the product page"
              value={values.descriptionHtml}
              onChange={(html) => onChange('descriptionHtml', html)}
            />
            <Form.Text id="product-description-help" className="d-block mt-2">
              Leave it empty to show the store's standard description. Pasted text comes in plain: format it with the toolbar.
            </Form.Text>
          </div>

          <fieldset className="mb-3">
            <legend className="form-label fw-bold small text-uppercase mb-1">Prices</legend>
            <Form.Text className="d-block mb-2">Leave a box empty to use the store price from Settings.</Form.Text>
            <Row className="g-2">
              {coverTypes.map((type) => (
                <Col key={type} xs={4}>
                  <Form.Label htmlFor={`price-${type}`} className="small fw-bold mb-1">{coverTypeName(type)}</Form.Label>
                  <div className="input-group input-group-sm">
                    <span className="input-group-text fw-bold">₹</span>
                    <Form.Control
                      id={`price-${type}`}
                      type="number"
                      min="1"
                      step="1"
                      className="customizer-select"
                      placeholder={String(storePrices?.[type] ?? '')}
                      value={values.coverPrices[type] ?? ''}
                      onChange={(e) => onChange('coverPrices', (prev) => ({ ...prev, [type]: e.target.value }))}
                    />
                  </div>
                </Col>
              ))}
            </Row>
          </fieldset>

          <Row className="g-3 mb-3 align-items-end">
            <Col sm={6}>
              <Form.Group controlId="product-discount">
                <Form.Label className="fw-bold small text-uppercase">Discount label</Form.Label>
                <Form.Control className="customizer-select" maxLength={50} placeholder="-40% (optional)" {...text('discount')} />
              </Form.Group>
            </Col>
            <Col sm={6}>
              <Form.Check
                type="checkbox"
                id="is-top-drop"
                label="Show in Top Drops (home page)"
                className="fw-bold mb-2"
                checked={values.isTopDrop}
                onChange={(e) => onChange('isTopDrop', e.target.checked)}
              />
            </Col>
          </Row>

          <div className="mb-3" role="group" aria-labelledby="product-categories-label">
            <div id="product-categories-label" className="form-label fw-bold small text-uppercase">Categories</div>
            {categories.length > 0 ? (
              <div className="d-flex flex-wrap gap-2">
                {categories.map((c) => {
                  const on = values.categoryIds.includes(c.id);
                  return (
                    <Button
                      key={c.id}
                      variant="chip"
                      active={on}
                      aria-pressed={on}
                      className="d-inline-flex align-items-center gap-1"
                      onClick={() => toggleCategory(c.id)}
                    >
                      {on && <Check size={14} strokeWidth={2.5} />} {c.name}
                    </Button>
                  );
                })}
              </div>
            ) : (
              <p className="small text-secondary mb-0">
                No categories yet. <Link to="/admin/categories" onClick={onHide}>Create some</Link> first.
              </p>
            )}
          </div>

          <div className="mb-3">
            <Form.Label htmlFor="product-tags" className="fw-bold small text-uppercase">Search tags</Form.Label>
            <TagInput
              id="product-tags"
              tags={values.tags}
              suggestions={tagSuggestions}
              describedBy="product-tags-help"
              onChange={(tags) => onChange('tags', tags)}
            />
            <Form.Text id="product-tags-help" className="d-block mt-2">
              Words shoppers might search for. Press Enter or a comma after each one.
              {values.tags.length > 0 && ` ${pluralize(values.tags.length, 'tag')}.`}
            </Form.Text>
          </div>

          <fieldset>
            <legend className="form-label fw-bold small text-uppercase mb-1">Specifications</legend>
            <Form.Text className="d-block mb-2">Shown in a card on the product page, e.g. Finish: Matte.</Form.Text>
            {values.specs.map((spec, i) => (
              // Rows have no id of their own; position is fine as they're only added at the end or removed
              <div key={i} className="d-flex gap-2 mb-2">
                <Form.Control size="sm" className="customizer-select admin-spec-label" placeholder="Label" aria-label={`Spec ${i + 1} label`} maxLength={60} value={spec.label} onChange={(e) => setSpec(i, 'label', e.target.value)} />
                <Form.Control size="sm" className="customizer-select" placeholder="Value" aria-label={`Spec ${i + 1} value`} maxLength={300} value={spec.value} onChange={(e) => setSpec(i, 'value', e.target.value)} />
                <Button size="sm" variant="outline-danger" aria-label={`Remove spec ${i + 1}`} onClick={() => onChange('specs', (specs) => specs.filter((_, j) => j !== i))}>
                  <X size={14} />
                </Button>
              </div>
            ))}
            {values.specs.length < 20 && (
              <Button size="sm" variant="ink-outline" className="d-inline-flex align-items-center gap-1" onClick={() => onChange('specs', (specs) => [...specs, { label: '', value: '' }])}>
                <Plus size={14} /> Add a spec
              </Button>
            )}
          </fieldset>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="ink-outline" onClick={onHide}>Cancel</Button>
          <Button type="submit" className="btn-primary-custom" disabled={saving || values.images.length === 0 || Boolean(skuTakenBy)}>
            {saving ? 'Saving...' : isEditing ? 'Save Changes' : 'Add Product'}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  );
}
