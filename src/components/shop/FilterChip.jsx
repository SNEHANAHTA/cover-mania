import { Button } from 'react-bootstrap';

// One filter option (a Bootstrap toggle button). `meta` is the small grey text after the label,
// e.g. a design count or a price. Options with a count of 0 are disabled unless already selected.
export default function FilterChip({ active = false, meta, disabled = false, title, onClick, children }) {
  return (
    <Button
      variant="chip"
      active={active}
      aria-pressed={active}
      disabled={disabled && !active}
      title={title}
      onClick={onClick}
      className="d-inline-flex align-items-center gap-2"
    >
      {children}
      {meta !== undefined && <span className="filter-chip-meta">{meta}</span>}
    </Button>
  );
}
