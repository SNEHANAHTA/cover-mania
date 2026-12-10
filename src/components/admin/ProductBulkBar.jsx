import { useState } from 'react';
import { Alert, Button, Form } from 'react-bootstrap';
import { X } from 'lucide-react';
import ConfirmDeleteModal from './ConfirmDeleteModal';
import { pluralize } from '../../utils/format';

const ACTIONS = [
  { value: 'addCategory', label: 'Add to category' },
  { value: 'removeCategory', label: 'Remove from category' },
  { value: 'setDiscount', label: 'Set discount label' },
  { value: 'topDropOn', label: 'Show in Top Drops' },
  { value: 'topDropOff', label: 'Remove from Top Drops' },
  { value: 'delete', label: 'Delete' },
];

// Shown while products are ticked: pick one change and apply it to all of them.
// onApply(change) resolves to '' or an error message.
export default function ProductBulkBar({ count, categories, onApply, onClear }) {
  const [action, setAction] = useState('addCategory');
  const [categoryId, setCategoryId] = useState('');
  const [discount, setDiscount] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [confirming, setConfirming] = useState(false);

  const needsCategory = action === 'addCategory' || action === 'removeCategory';

  const run = async () => {
    const change = { action };
    if (needsCategory) change.categoryId = Number(categoryId);
    if (action === 'setDiscount') change.discount = discount;
    if (action === 'topDropOn' || action === 'topDropOff') Object.assign(change, { action: 'setTopDrop', value: action === 'topDropOn' });
    setBusy(true);
    setError('');
    const message = await onApply(change);
    setBusy(false);
    setConfirming(false);
    setError(message);
  };

  const submit = (e) => {
    e.preventDefault();
    if (action === 'delete') setConfirming(true);
    else run();
  };

  return (
    <Form className="order-card admin-bulk-bar mb-3" onSubmit={submit} aria-label="Change the selected products">
      <div className="d-flex flex-wrap align-items-center gap-2">
        <strong className="me-1">{pluralize(count, 'product')} selected</strong>
        <Form.Select size="sm" className="custom-brutalist-select w-auto" aria-label="Change" value={action} onChange={(e) => setAction(e.target.value)}>
          {ACTIONS.map((a) => <option key={a.value} value={a.value}>{a.label}</option>)}
        </Form.Select>
        {needsCategory && (
          <Form.Select size="sm" className="custom-brutalist-select w-auto" aria-label="Category" required value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
            <option value="">Choose category</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Form.Select>
        )}
        {action === 'setDiscount' && (
          <Form.Control
            size="sm"
            className="customizer-select w-auto"
            aria-label="Discount label"
            placeholder="-20% (empty removes it)"
            maxLength={50}
            value={discount}
            onChange={(e) => setDiscount(e.target.value)}
          />
        )}
        <Button type="submit" size="sm" variant={action === 'delete' ? 'danger' : 'ink'} disabled={busy}>
          {busy ? 'Working…' : 'Apply'}
        </Button>
        <Button size="sm" variant="ink-outline" className="ms-auto d-inline-flex align-items-center gap-1" onClick={onClear}>
          <X size={14} /> Clear selection
        </Button>
      </div>
      {error && <Alert variant="danger" className="fw-bold py-2 mt-2 mb-0">{error}</Alert>}

      <ConfirmDeleteModal
        show={confirming}
        title={`Delete ${pluralize(count, 'product')}?`}
        busy={busy}
        onCancel={() => setConfirming(false)}
        onConfirm={run}
      >
        They&apos;ll disappear from the shop and from every cart. Past orders keep their details. This can&apos;t be undone.
      </ConfirmDeleteModal>
    </Form>
  );
}
