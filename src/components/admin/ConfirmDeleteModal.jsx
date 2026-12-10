import { Button, Modal } from 'react-bootstrap';

// "Are you sure?" before deleting something. Keep the title and body set while `show` turns false,
// so the text doesn't blank out as the modal fades away.
export default function ConfirmDeleteModal({ show, title, busy = false, onCancel, onConfirm, children }) {
  return (
    <Modal show={show} onHide={onCancel} centered>
      <Modal.Header closeButton>
        <Modal.Title className="fw-bold">{title}</Modal.Title>
      </Modal.Header>
      <Modal.Body>{children}</Modal.Body>
      <Modal.Footer>
        <Button variant="ink-outline" onClick={onCancel}>Cancel</Button>
        <Button variant="danger" onClick={onConfirm} disabled={busy}>{busy ? 'Deleting...' : 'Delete'}</Button>
      </Modal.Footer>
    </Modal>
  );
}
