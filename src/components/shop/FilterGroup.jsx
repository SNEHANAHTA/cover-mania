import { useId } from 'react';
import { Collapse } from 'react-bootstrap';
import { Minus, Plus } from 'lucide-react';

// One filter group.
//   onToggle: makes the header a +/- button that collapses the group (desktop sidebar)
//   bare:     no header at all (the phone sheet showing a single group already has a title)
export default function FilterGroup({ title, value, open = true, onToggle, bare = false, children }) {
  const bodyId = useId();
  const heading = (
    <span>
      {title}
      {value && <span className="filter-group-value">{value}</span>}
    </span>
  );

  return (
    <section className="filter-group">
      {!bare && (onToggle ? (
        <button type="button" className="filter-group-head" aria-expanded={open} aria-controls={bodyId} onClick={onToggle}>
          {heading}
          {open ? <Minus size={15} strokeWidth={2.2} /> : <Plus size={15} strokeWidth={2.2} />}
        </button>
      ) : (
        <h3 className="filter-group-head">{heading}</h3>
      ))}
      <Collapse in={open}>
        <div id={bodyId}>
          <div className={bare ? 'pt-2' : 'pt-3'}>{children}</div>
        </div>
      </Collapse>
    </section>
  );
}
