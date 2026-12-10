import { Link } from 'react-router-dom';
import { Pencil } from 'lucide-react';
import { formatAddressLine } from './addressFormat';

// The chosen delivery address, with a link back to the address step
export default function ShippingToCard({ address }) {
  return (
    <div className="order-card mb-4">
      <div className="d-flex justify-content-between align-items-start mb-2">
        <h6 className="fw-bold text-uppercase mb-0">Shipping To</h6>
        <Link to="/checkout" className="fw-bold small text-dark d-inline-flex align-items-center gap-1">
          <Pencil size={14} /> Change
        </Link>
      </div>
      <div className="fw-bold">{address.full_name}</div>
      <div className="text-secondary small">{address.phone}</div>
      <div className="small mt-1">{formatAddressLine(address)}</div>
    </div>
  );
}
