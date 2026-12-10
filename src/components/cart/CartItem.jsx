import { Link } from 'react-router-dom';
import { Minus, Plus, Trash2 } from 'lucide-react';
import { parseUnitPrice } from '../../store/cartSlice';
import { formatPrice } from '../../utils/format';

import ProductImage from '../ProductImage';
const COVER_CHIP = { 'Glass Cover': 'is-glass', 'Hard Cover': 'is-hard', 'Soft Cover': 'is-soft' };

// One cart line: thumbnail, cover/phone details, quantity stepper and price.
// onQuantityChange(newQuantity); onRemove() asks for confirmation first (see useRemoveFromCartConfirm).
export default function CartItem({ item, onQuantityChange, onRemove }) {
  const unitPrice = parseUnitPrice(item.priceRange);
  const productUrl = `/product/${item.id}`;

  return (
    <div className="cart-item">
      <Link to={productUrl} className="cart-item-thumb">
        <ProductImage src={item.image} size="thumb" alt={item.title} />
      </Link>

      <div className="cart-item-body">
        <div className="cart-item-top">
          <Link to={productUrl} className="cart-item-title">{item.title}</Link>
          <button
            type="button"
            onClick={onRemove}
            className="cart-remove"
            aria-label={`Remove ${item.title} from cart`}
            title="Remove"
          >
            <Trash2 size={15} />
          </button>
        </div>

        <div className="cart-item-meta">
          {item.coverType && <span className={`cart-chip ${COVER_CHIP[item.coverType] || ''}`}>{item.coverType}</span>}
          {(item.brand || item.model) && <span>{[item.brand, item.model].filter(Boolean).join(' · ')}</span>}
        </div>
        {item.problem && <p className="cart-item-problem" role="alert">{item.problem}</p>}

        <div className="cart-item-bottom">
          <div className="cart-qty">
            <button
              type="button"
              onClick={() => onQuantityChange(item.quantity - 1)}
              disabled={item.quantity <= 1}
              aria-label="Decrease quantity"
            >
              <Minus size={14} strokeWidth={2.5} />
            </button>
            <span aria-live="polite">{item.quantity}</span>
            <button
              type="button"
              onClick={() => onQuantityChange(item.quantity + 1)}
              aria-label="Increase quantity"
            >
              <Plus size={14} strokeWidth={2.5} />
            </button>
          </div>
          <div className="cart-item-price">
            <strong>{formatPrice(unitPrice * item.quantity)}</strong>
            {item.quantity > 1 && <small>{formatPrice(unitPrice)} each</small>}
          </div>
        </div>
      </div>
    </div>
  );
}
