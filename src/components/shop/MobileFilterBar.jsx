import { Badge, Button, Stack } from 'react-bootstrap';
import { ChevronDown, SlidersHorizontal, Tag } from 'lucide-react';
import { SORT_OPTIONS } from '../../utils/shopFilters';

const Pill = ({ on, onClick, children, ...props }) => (
  <Button variant="soft" active={on} onClick={onClick} className="d-inline-flex align-items-center gap-1 flex-shrink-0" {...props}>
    {children}
  </Button>
);

const caret = <ChevronDown size={15} strokeWidth={2.2} />;

// Phones/tablets: sticky row of pills under the header. Each opens the filter sheet on one group
// (or all of them); "On sale" toggles straight away.
export default function MobileFilterBar({ shop, onOpen }) {
  const { active, brand, model, coverType, typeName, style, offer, sort, update, categories } = shop;
  const sortLabel = SORT_OPTIONS.find((o) => o.value === sort)?.label;

  return (
    <div className="shop-bar d-lg-none">
      <Stack direction="horizontal" gap={2} className="shop-bar-scroll">
        <Pill on={active.length > 0} onClick={() => onOpen('all')}>
          <SlidersHorizontal size={15} strokeWidth={2.2} /> Filters
          {active.length > 0 && <Badge pill bg="pink">{active.length}</Badge>}
        </Pill>
        <Pill on={Boolean(brand)} onClick={() => onOpen('phone')}>{brand ? (model || brand) : 'Phone'} {caret}</Pill>
        <Pill on={Boolean(coverType)} onClick={() => onOpen('type')}>{coverType ? typeName : 'Cover type'} {caret}</Pill>
        {categories.length > 0 && (
          <Pill on={Boolean(style)} onClick={() => onOpen('style')}>{style ? style.name : 'Category'} {caret}</Pill>
        )}
        <Pill on={Boolean(offer)} aria-pressed={Boolean(offer)} onClick={() => update({ sale: offer ? '' : '1' })}>
          <Tag size={14} strokeWidth={2.2} /> {offer ? offer.label : 'On sale'}
        </Pill>
        <Pill on={sort !== 'featured'} onClick={() => onOpen('sort')}>{sort !== 'featured' ? sortLabel : 'Sort'} {caret}</Pill>
      </Stack>
    </div>
  );
}
