import { Button, Modal } from 'react-bootstrap';

// Confirms deleting a saved address; shown while `address` is set
export default function DeleteAddressModal({ address, onCancel, onConfirm }) {
  return (
    <Modal show={Boolean(address)} onHide={onCancel} centered>
      <Modal.Header closeButton>
        <Modal.Title className="fw-bold">Delete Address</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        Are you sure you want to delete this address for <strong>{address?.full_name}</strong>? This can't be undone.
      </Modal.Body>
      <Modal.Footer>
        <button type="button" className="modal-cancel-btn" onClick={onCancel}>Cancel</button>
        <Button variant="danger" onClick={onConfirm}>Delete</Button>
      </Modal.Footer>
    </Modal>
  );
}
