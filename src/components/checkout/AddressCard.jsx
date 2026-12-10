import { Form } from 'react-bootstrap';
import { Pencil, Trash2 } from 'lucide-react';
import { formatAddressLine } from './addressFormat';

// A saved address in the checkout picker. Clicking anywhere on the card selects it.
export default function AddressCard({ address, selected, onSelect, onEdit, onDelete }) {
  // The icon buttons sit inside the clickable card, so their clicks mustn't also select it
  const iconClick = (action) => (e) => {
    e.stopPropagation();
    action(address);
  };

  return (
    <div className={`order-card d-flex gap-3 checkout-address${selected ? ' is-selected' : ''}`} onClick={onSelect}>
      <Form.Check type="radio" name="address" checked={selected} onChange={onSelect} className="mt-1" />
      <div className="flex-grow-1">
        <div className="fw-bold d-flex align-items-center gap-2">
          {address.full_name}
          {address.is_default && <span className="badge-discount checkout-default-badge px-2 py-1">DEFAULT</span>}
        </div>
        <div className="text-secondary small">{address.phone}</div>
        <div className="small mt-1">{formatAddressLine(address)}</div>
      </div>
      <div className="address-card-actions">
        <button
          type="button"
          className="address-action-btn edit"
          onClick={iconClick(onEdit)}
          title="Edit address"
          aria-label="Edit address"
        >
          <Pencil size={15} />
        </button>
        <button
          type="button"
          className="address-action-btn delete"
          onClick={iconClick(onDelete)}
          title="Delete address"
          aria-label="Delete address"
        >
          <Trash2 size={15} />
        </button>
      </div>
    </div>
  );
}
