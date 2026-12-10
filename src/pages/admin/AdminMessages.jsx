import { useState } from 'react';
import { Alert, Button } from 'react-bootstrap';
import { Mail, MailOpen, Reply, Trash2 } from 'lucide-react';
import ConfirmDeleteModal from '../../components/admin/ConfirmDeleteModal';
import { useAdminRequest, useAdminResource } from '../../hooks/useAdminApi';
import { formatOrderDateTime } from '../../utils/adminOrders';
import { pluralize } from '../../utils/format';

// Contact form messages, newest first. Opening one marks it read; replies go out from your own email app.
const AdminMessages = () => {
  const request = useAdminRequest();
  const { data: messages, setData, loading, error: loadError } = useAdminResource('/messages');
  const [openId, setOpenId] = useState(null);
  const [error, setError] = useState('');
  const [deleting, setDeleting] = useState({ show: false, message: null, busy: false });

  const setRead = async (message, isRead) => {
    setData((list) => list.map((m) => (m.id === message.id ? { ...m, is_read: isRead } : m)));
    try {
      await request(`/messages/${message.id}`, { method: 'PUT', body: { is_read: isRead } });
    } catch (err) {
      setError(err.message);
      setData((list) => list.map((m) => (m.id === message.id ? { ...m, is_read: !isRead } : m)));
    }
  };

  const toggleOpen = (message) => {
    const opening = openId !== message.id;
    setOpenId(opening ? message.id : null);
    if (opening && !message.is_read) setRead(message, true);
  };

  const remove = async () => {
    setDeleting((d) => ({ ...d, busy: true }));
    try {
      await request(`/messages/${deleting.message.id}`, { method: 'DELETE' });
      setData((list) => list.filter((m) => m.id !== deleting.message.id));
      setDeleting((d) => ({ ...d, show: false, busy: false }));
    } catch (err) {
      setError(err.message);
      setDeleting((d) => ({ ...d, show: false, busy: false }));
    }
  };

  const unread = (messages || []).filter((m) => !m.is_read).length;

  return (
    <div>
      <h1 className="section-title-sm fw-bold mb-2">Messages</h1>
      <p className="small text-secondary fw-bold mb-4">
        From the Contact page{messages ? ` · ${pluralize(messages.length, 'message')}, ${unread} unread` : ''}.
      </p>
      {(loadError || error) && <Alert variant="danger" className="fw-bold">{loadError || error}</Alert>}
      {loading && !messages && <p className="fw-bold">Loading…</p>}
      {messages && !messages.length && <div className="order-card text-center fw-bold py-4">No messages yet.</div>}

      <ul className="list-unstyled d-flex flex-column gap-2">
        {(messages || []).map((m) => {
          const open = openId === m.id;
          return (
            <li key={m.id} className={`order-card admin-message${m.is_read ? '' : ' is-unread'}`}>
              <button type="button" className="admin-message-head" aria-expanded={open} onClick={() => toggleOpen(m)}>
                {m.is_read ? <MailOpen size={18} aria-hidden="true" /> : <Mail size={18} aria-hidden="true" />}
                <span className="fw-bold text-truncate">{m.name}</span>
                <span className="small text-secondary text-truncate d-none d-md-inline">{m.email}</span>
                <span className="admin-message-preview text-truncate small">{m.body}</span>
                <span className="small text-secondary text-nowrap ms-auto">{formatOrderDateTime(m.created_at)}</span>
              </button>
              {open && (
                <div className="admin-message-body">
                  <p className="small mb-2"><a href={`mailto:${m.email}`} className="fw-bold text-reset">{m.email}</a></p>
                  <p className="admin-review-body">{m.body}</p>
                  <div className="d-flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      variant="ink"
                      className="d-inline-flex align-items-center gap-1"
                      href={`mailto:${m.email}?subject=${encodeURIComponent('Re: your message to CoverMania')}`}
                    >
                      <Reply size={14} /> Reply by email
                    </Button>
                    <Button size="sm" variant="ink-outline" onClick={() => setRead(m, !m.is_read)}>
                      Mark as {m.is_read ? 'unread' : 'read'}
                    </Button>
                    <Button size="sm" variant="outline-danger" className="d-inline-flex align-items-center gap-1 ms-auto" onClick={() => setDeleting({ show: true, message: m, busy: false })}>
                      <Trash2 size={14} /> Delete
                    </Button>
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>

      <ConfirmDeleteModal
        show={deleting.show}
        title="Delete this message?"
        busy={deleting.busy}
        onCancel={() => setDeleting((d) => ({ ...d, show: false }))}
        onConfirm={remove}
      >
        The message from {deleting.message?.name} will be gone for good.
      </ConfirmDeleteModal>
    </div>
  );
};

export default AdminMessages;
