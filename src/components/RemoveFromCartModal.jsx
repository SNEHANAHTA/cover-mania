import { Modal, Toast } from 'react-bootstrap';
import { Heart, ShoppingBag, Trash2, X } from 'lucide-react';
import './RemoveFromCartModal.css';

// Asks whether to remove a cart item or move it to the wishlist instead
export const RemoveFromCartModal = ({ show, inWishlist, busy, error, onClose, onRemove, onMoveToWishlist }) => (
  <Modal
    show={show}
    onHide={onClose}
    centered
    dialogClassName="rcm-dialog"
    contentClassName="rcm-content"
    aria-labelledby="rcm-title"
    aria-describedby="rcm-text"
  >
    <button type="button" className="rcm-close" onClick={onClose} aria-label="Close" disabled={busy}>
      <X size={18} />
    </button>

    <div className="rcm-icon" aria-hidden="true"><ShoppingBag size={24} strokeWidth={2.25} /></div>
    <h2 className="rcm-title" id="rcm-title">Remove this item?</h2>
    <p className="rcm-text" id="rcm-text">
      {inWishlist
        ? 'It’s already saved in your wishlist, so you can find it there anytime.'
        : 'Not sure yet? Move it to your wishlist and come back to it later.'}
    </p>

    {error && <p className="rcm-error" role="alert">{error}</p>}

    <div className="rcm-actions">
      <button type="button" className="rcm-btn is-wishlist" onClick={onMoveToWishlist} disabled={busy}>
        <Heart size={16} strokeWidth={2.5} /> {busy ? 'Saving…' : 'Move to wishlist'}
      </button>
      <button type="button" className="rcm-btn is-remove" onClick={onRemove} disabled={busy}>
        <Trash2 size={16} strokeWidth={2.25} /> Remove
      </button>
    </div>
  </Modal>
);

export const MovedToWishlistToast = ({ show, onClose, onView }) => (
  <div className="rcm-toast-wrap" aria-live="polite">
    <Toast show={show} onClose={onClose} autohide delay={3500} className="rcm-toast">
      <Heart size={18} fill="currentColor" />
      <span>Saved to your wishlist</span>
      <button type="button" onClick={onView}>View</button>
    </Toast>
  </div>
);
