import { Button, Modal } from 'react-bootstrap';

export default function LogoutModal({ show, onCancel, onConfirm }) {
  return (
    <Modal show={show} onHide={onCancel} centered>
      <Modal.Header closeButton>
        <Modal.Title className="fw-bold">Log Out</Modal.Title>
      </Modal.Header>
      <Modal.Body>Are you sure you want to log out?</Modal.Body>
      <Modal.Footer>
        <button type="button" className="modal-cancel-btn" onClick={onCancel}>Cancel</button>
        <Button variant="danger" onClick={onConfirm}>Logout</Button>
      </Modal.Footer>
    </Modal>
  );
}
