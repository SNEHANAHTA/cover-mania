import { Button, Form, Stack } from 'react-bootstrap';
import { X } from 'lucide-react';
import { SORT_OPTIONS } from '../../utils/shopFilters';
import { pluralize } from '../../utils/format';

// "Clear all" text button
export const ClearButton = ({ onClick, children = 'Clear all' }) => (
  <Button variant="link" size="sm" className="link-body-emphasis p-0" onClick={onClick}>{children}</Button>
);

// Desktop bar above the grid: removable chips for the active filters, and the sort menu
export default function ShopToolbar({ shop, loading }) {
  const { active, clear, sort, update, items } = shop;

  return (
    <div className="shop-toolbar d-none d-lg-flex align-items-center justify-content-between gap-3">
      <Stack direction="horizontal" gap={2} className="flex-wrap">
        {active.length > 0 ? (
          <>
            {active.map(({ key, label }) => (
              <Button
                key={key}
                variant="soft"
                size="sm"
                className="d-inline-flex align-items-center gap-1"
                onClick={() => clear(key)}
                aria-label={`Remove ${label} filter`}
              >
                {label} <X size={13} strokeWidth={2.5} />
              </Button>
            ))}
            <ClearButton onClick={() => clear()} />
          </>
        ) : (
          <span className="small text-body-secondary">
            {loading ? 'Loading designs…' : `Showing all ${pluralize(items.length, 'design')}`}
          </span>
        )}
      </Stack>

      <Form.Group controlId="shop-sort" className="d-flex align-items-center gap-2 flex-shrink-0">
        <Form.Label className="small text-body-secondary text-nowrap mb-0">Sort by</Form.Label>
        <Form.Select
          className="shop-sort-select"
          value={sort}
          onChange={(e) => update({ sort: e.target.value === 'featured' ? '' : e.target.value })}
        >
          {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </Form.Select>
      </Form.Group>
    </div>
  );
}
