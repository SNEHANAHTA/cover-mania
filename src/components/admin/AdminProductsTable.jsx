import { memo } from 'react';
import { Button, Form } from 'react-bootstrap';
import { Pencil, Trash2 } from 'lucide-react';
import AdminTable from './AdminTable';

import ProductImage from '../ProductImage';
// Memoised: after a save, delete or tick only the rows that changed re-render
const ProductRow = memo(function ProductRow({ product, categoryNames, selected, onToggle, onEdit, onDelete }) {
  const names = (product.categoryIds || []).map((id) => categoryNames.get(id)).filter(Boolean);
  const ownPrices = Object.keys(product.coverPrices || {}).length > 0;
  return (
    <tr className={selected ? 'is-selected' : undefined}>
      <td>
        <Form.Check
          type="checkbox"
          className="admin-check"
          aria-label={`Select ${product.title}`}
          checked={selected}
          onChange={() => onToggle(product.id)}
        />
      </td>
      <td><ProductImage src={product.image} size="thumb" className="admin-product-thumb" /></td>
      <td>
        <div className="fw-bold">{product.title}</div>
        {product.sku && <div className="small text-secondary">SKU {product.sku}</div>}
      </td>
      <td className="admin-category-list text-secondary">{names.length ? names.join(', ') : '—'}</td>
      <td className="text-nowrap">
        {product.priceRange}
        {ownPrices && <div className="small text-secondary">Own prices</div>}
      </td>
      <td>{product.discount || '—'}</td>
      <td>{product.isTopDrop ? 'Yes' : 'No'}</td>
      <td className="text-end text-nowrap">
        <Button size="sm" variant="ink-outline" className="me-2" aria-label={`Edit ${product.title}`} onClick={() => onEdit(product)}>
          <Pencil size={14} />
        </Button>
        <Button size="sm" variant="outline-danger" aria-label={`Delete ${product.title}`} onClick={() => onDelete(product)}>
          <Trash2 size={14} />
        </Button>
      </td>
    </tr>
  );
});

// The catalogue in one table, with a tick box per row. Memoised (with stable callbacks and
// categoryNames) so typing in the product form or opening a modal doesn't re-render every row.
// `categoryNames` maps category id -> name; `selected` is a Set of product ids.
function AdminProductsTable({ products, categoryNames, loading, emptyText, selected, onToggle, onToggleAll, onEdit, onDelete }) {
  const allOn = products.length > 0 && products.every((p) => selected.has(p.id));
  const someOn = !allOn && products.some((p) => selected.has(p.id));
  const columns = [
    <Form.Check
      key="all"
      type="checkbox"
      className="admin-check"
      aria-label={allOn ? 'Unselect all shown products' : 'Select all shown products'}
      checked={allOn}
      ref={(el) => { if (el) el.indeterminate = someOn; }}
      onChange={() => onToggleAll(!allOn)}
      disabled={!products.length}
    />,
    'Image', 'Title', 'Categories', 'Prices', 'Discount', 'Top Drop', '',
  ];
  return (
    <AdminTable columns={columns} loading={loading} empty={products.length === 0} emptyText={emptyText}>
      {products.map((product) => (
        <ProductRow
          key={product.id}
          product={product}
          categoryNames={categoryNames}
          selected={selected.has(product.id)}
          onToggle={onToggle}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      ))}
    </AdminTable>
  );
}

export default memo(AdminProductsTable);
