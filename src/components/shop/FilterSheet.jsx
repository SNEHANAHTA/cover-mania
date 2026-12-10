import { Button, ListGroup, Offcanvas } from 'react-bootstrap';
import { Check } from 'lucide-react';
import FilterPanel from './FilterPanel';
import { FILTER_GROUPS, SORT_OPTIONS } from '../../utils/shopFilters';
import { pluralize } from '../../utils/format';

// Phones/tablets: bottom sheet showing every filter ('all'), one group ('phone', 'type', …) or sorting ('sort').
// Filters apply as they're tapped; the footer button just closes the sheet.
export default function FilterSheet({ view, show, onHide, shop }) {
  const { active, groupValues, clear, sort, update, items } = shop;
  const title = view === 'all' ? 'Filters' : view === 'sort' ? 'Sort by' : FILTER_GROUPS[view]?.title;
  const canClear = view === 'all' ? active.length > 0 : Boolean(groupValues[view]);

  return (
    <Offcanvas show={show} onHide={onHide} placement="bottom" className="shop-sheet">
      <Offcanvas.Header closeButton>
        <Offcanvas.Title className="fs-6 fw-bold">{title}</Offcanvas.Title>
      </Offcanvas.Header>

      <Offcanvas.Body>
        {view === 'sort' ? (
          <ListGroup variant="flush" className="sort-list">
            {SORT_OPTIONS.map((o) => (
              <ListGroup.Item
                key={o.value}
                action
                active={sort === o.value}
                className="d-flex justify-content-between align-items-center px-0"
                onClick={() => { update({ sort: o.value === 'featured' ? '' : o.value }); onHide(); }}
              >
                {o.label}
                {sort === o.value && <Check size={18} strokeWidth={2.5} />}
              </ListGroup.Item>
            ))}
          </ListGroup>
        ) : (
          <FilterPanel shop={shop} only={view === 'all' ? undefined : view} />
        )}
      </Offcanvas.Body>

      {view !== 'sort' && (
        <div className="shop-sheet-foot d-flex gap-2">
          <Button variant="chip" disabled={!canClear} onClick={() => clear(view === 'all' ? undefined : view)}>
            Clear
          </Button>
          <Button variant="ink" className="flex-grow-1" onClick={onHide}>
            Show {pluralize(items.length, 'design')}
          </Button>
        </div>
      )}
    </Offcanvas>
  );
}
