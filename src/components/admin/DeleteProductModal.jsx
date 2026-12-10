import { Button, Modal } from 'react-bootstrap';

// Confirmation before deleting a product; open while `product` is set
export default function DeleteProductModal({ product, onCancel, onConfirm }) {
  return (
    <Modal show={!!product} onHide={onCancel} centered>
      <Modal.Header closeButton>
        <Modal.Title className="fw-bold">Delete Product</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        Are you sure you want to delete <strong>{product?.title}</strong>? This will also remove it from any carts and wishlists. This can't be undone.
      </Modal.Body>
      <Modal.Footer>
        <Button variant="outline-dark" onClick={onCancel}>Cancel</Button>
        <Button variant="danger" onClick={onConfirm}>Delete</Button>
      </Modal.Footer>
    </Modal>
  );
}
