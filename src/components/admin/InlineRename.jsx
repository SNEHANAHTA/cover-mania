import { useState } from 'react';
import { Button, Form } from 'react-bootstrap';
import { Check, Pencil, X } from 'lucide-react';

// A name with a pencil button that turns it into a text box. onSave(newName) resolves truthy when it
// worked; Escape or the X cancels. `as` wraps the name when it isn't being edited (e.g. a heading),
// and `className` styles that element.
export default function InlineRename({ name, label, onSave, maxLength = 100, as = 'span', className = '' }) {
  const Tag = as;
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(name);
  const [saving, setSaving] = useState(false);

  const start = () => {
    setValue(name);
    setEditing(true);
  };

  const save = async (e) => {
    e.preventDefault();
    const next = value.replace(/\s+/g, ' ').trim();
    if (!next || next === name) {
      setEditing(false);
      return;
    }
    setSaving(true);
    const ok = await onSave(next);
    setSaving(false);
    if (ok) setEditing(false);
  };

  if (!editing) {
    return (
      <span className="d-inline-flex align-items-center gap-1">
        <Tag className={`mb-0 ${className}`}>{name}</Tag>
        <Button size="sm" variant="link" className="admin-rename-btn" aria-label={`Rename ${label || name}`} onClick={start}>
          <Pencil size={13} />
        </Button>
      </span>
    );
  }

  return (
    <Form onSubmit={save} className="d-inline-flex align-items-center gap-1">
      <Form.Control
        size="sm"
        autoFocus
        className="customizer-select admin-rename-input"
        aria-label={`New name for ${label || name}`}
        maxLength={maxLength}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Escape') setEditing(false); }}
        disabled={saving}
      />
      <Button type="submit" size="sm" variant="ink" aria-label="Save name" disabled={saving}><Check size={14} /></Button>
      <Button size="sm" variant="ink-outline" aria-label="Cancel renaming" onClick={() => setEditing(false)} disabled={saving}><X size={14} /></Button>
    </Form>
  );
}
