import { memo } from 'react';
import { Button, Form } from 'react-bootstrap';
import { ArrowDown, ArrowUp, Trash2 } from 'lucide-react';
import AdminTable from './AdminTable';
import InlineRename from './InlineRename';
import { coverTypes } from '../../utils/mockData';
import { coverTypeName, coverTypeSlug } from '../../utils/shopFilters';
import { pluralize } from '../../utils/format';

const COLUMNS = ['Model', 'On sale', ...coverTypes.map(coverTypeName), ''];

// One model: rename, pause, a switch per cover type (all saved straight away), move and delete.
// The last cover type left can't be switched off.
const ModelRow = memo(function ModelRow({ model, busy, first, last, onToggle, onRename, onAvailable, onMove, onDelete }) {
  const paused = model.available === false;
  return (
    <tr className={paused ? 'is-paused' : undefined}>
      <td className="fw-bold">
        <InlineRename name={model.name} label={`${model.brand} ${model.name}`} onSave={(name) => onRename(model, name)} />
        {paused && <div className="small text-secondary fw-normal">Paused: shoppers can&apos;t pick it</div>}
      </td>
      <td>
        <Form.Check
          type="switch"
          id={`model-${model.id}-available`}
          aria-label={`${model.name} on sale`}
          className="admin-switch mb-0"
          checked={!paused}
          disabled={busy}
          onChange={() => onAvailable(model, paused)}
        />
      </td>
      {coverTypes.map((type) => {
        const on = model.coverTypes.includes(type);
        return (
          <td key={type}>
            <Form.Check
              type="switch"
              id={`model-${model.id}-${coverTypeSlug(type)}`}
              aria-label={`${model.name}: ${coverTypeName(type)} cover`}
              className="admin-switch mb-0"
              checked={on}
              disabled={busy || (on && model.coverTypes.length === 1)}
              onChange={() => onToggle(model, type)}
            />
          </td>
        );
      })}
      <td className="text-end text-nowrap">
        <Button size="sm" variant="ink-outline" className="me-1" aria-label={`Move ${model.name} up`} disabled={first || busy} onClick={() => onMove(model, -1)}><ArrowUp size={14} /></Button>
        <Button size="sm" variant="ink-outline" className="me-2" aria-label={`Move ${model.name} down`} disabled={last || busy} onClick={() => onMove(model, 1)}><ArrowDown size={14} /></Button>
        <Button size="sm" variant="outline-danger" aria-label={`Delete ${model.name}`} onClick={() => onDelete(model)}>
          <Trash2 size={14} />
        </Button>
      </td>
    </tr>
  );
});

// A brand's models in one table, with rename / move / delete for the whole brand.
// `busyIds` holds the ids of models with a change being saved.
function BrandModelsTable({
  brand, models, busyIds, firstBrand, lastBrand,
  onToggle, onRename, onAvailable, onMove, onDeleteModel, onRenameBrand, onMoveBrand, onDeleteBrand,
}) {
  const paused = models.filter((m) => m.available === false).length;
  return (
    <section>
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
        <div className="d-flex flex-wrap align-items-center gap-2">
          <InlineRename as="h2" className="h5 fw-bold" name={brand} label={`brand ${brand}`} onSave={(name) => onRenameBrand(brand, name)} />
          <span className="text-secondary fw-semibold small">
            · {pluralize(models.length, 'model')}{paused ? `, ${paused} paused` : ''}
          </span>
        </div>
        <div className="d-flex gap-1">
          <Button size="sm" variant="ink-outline" aria-label={`Move ${brand} up`} disabled={firstBrand} onClick={() => onMoveBrand(brand, -1)}><ArrowUp size={14} /></Button>
          <Button size="sm" variant="ink-outline" className="me-1" aria-label={`Move ${brand} down`} disabled={lastBrand} onClick={() => onMoveBrand(brand, 1)}><ArrowDown size={14} /></Button>
          <Button size="sm" variant="outline-danger" onClick={() => onDeleteBrand(brand, models.length)}>
            Delete brand
          </Button>
        </div>
      </div>
      <AdminTable columns={COLUMNS}>
        {models.map((model, i) => (
          <ModelRow
            key={model.id}
            model={model}
            busy={busyIds.has(model.id)}
            first={i === 0}
            last={i === models.length - 1}
            onToggle={onToggle}
            onRename={onRename}
            onAvailable={onAvailable}
            onMove={onMove}
            onDelete={onDeleteModel}
          />
        ))}
      </AdminTable>
    </section>
  );
}

export default memo(BrandModelsTable);
