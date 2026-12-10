import { useMemo, useState } from 'react';
import { Alert, Button, Form } from 'react-bootstrap';
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import AdminTable from '../../components/admin/AdminTable';
import ConfirmDeleteModal from '../../components/admin/ConfirmDeleteModal';
import InlineRename from '../../components/admin/InlineRename';
import useAdminOptions from '../../hooks/useAdminOptions';
import { useCategories } from '../../hooks/useStoreOptions';
import { addCategory, deleteCategory, renameCategory, reorderCategories, updateCategory } from '../../store/optionsSlice';
import { pluralize } from '../../utils/format';
import { coverTypes } from '../../utils/mockData';
import { coverTypeList, coverTypeName, coverTypeSlug } from '../../utils/shopFilters';

const COLUMNS = ['Category', 'Shop link', 'Products', ...coverTypes.map(coverTypeName), ''];

// Ticks or unticks one type, keeping the store's order
const toggled = (types, type) =>
  coverTypes.filter((t) => (t === type ? !types.includes(t) : types.includes(t)));

// Design categories (Anime, Spider-Man, Transparent, ...): the Shop's category filter.
// Products are put in categories from the product form on the Products page.
const AdminCategories = () => {
  const categories = useCategories();
  const { items: products, loaded: productsLoaded } = useSelector((state) => state.products);
  const { ready, loadError, retry, error, clearError, busy, run } = useAdminOptions();
  const [name, setName] = useState('');
  // The cover types a new category's designs can be made in (all = no limit)
  const [types, setTypes] = useState(coverTypes);
  const [saving, setSaving] = useState(false);
  // { category, count } the delete modal asks about; kept while it fades out
  const [confirm, setConfirm] = useState({ show: false });
  const [deleting, setDeleting] = useState(false);

  // category id -> number of products in it
  const counts = useMemo(() => {
    const map = new Map();
    products.forEach((p) => (p.categoryIds || []).forEach((id) => map.set(id, (map.get(id) || 0) + 1)));
    return map;
  }, [products]);

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    if (await run(addCategory({ name, coverTypes: types }))) {
      setName('');
      setTypes(coverTypes);
    }
    setSaving(false);
  };

  // Saved straight away; the last type left can't be switched off
  const toggleType = (category, type) =>
    run(updateCategory({ id: category.id, coverTypes: toggled(category.coverTypes || coverTypes, type) }), category.id);

  const closeConfirm = () => setConfirm((c) => ({ ...c, show: false }));

  const rename = async (category, newName) => Boolean(await run(renameCategory({ id: category.id, name: newName })));
  const move = (index, by) => {
    const ids = categories.map((c) => c.id);
    [ids[index], ids[index + by]] = [ids[index + by], ids[index]];
    run(reorderCategories(ids));
  };

  const confirmDelete = async () => {
    setDeleting(true);
    await run(deleteCategory(confirm.category.id));
    setDeleting(false);
    closeConfirm();
  };

  let content;
  if (!ready) {
    content = loadError ? (
      <Alert variant="danger" className="d-flex flex-wrap align-items-center justify-content-between gap-2">
        <span className="fw-bold">{loadError}</span>
        <Button size="sm" variant="ink-outline" onClick={retry}>Try again</Button>
      </Alert>
    ) : (
      <p className="fw-bold">Loading categories...</p>
    );
  } else {
    content = (
      <>
        <Form onSubmit={submit} className="order-card mb-4">
          <Form.Label htmlFor="new-category" className="h6 fw-bold text-uppercase mb-3">Add a category</Form.Label>
          <div className="d-flex flex-column flex-sm-row gap-2 gap-sm-3">
            <Form.Control
              id="new-category"
              className="customizer-select admin-category-input"
              placeholder="e.g. Transparent"
              autoComplete="off"
              maxLength={100}
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
            <Button type="submit" className="btn-primary-custom d-inline-flex align-items-center justify-content-center gap-2 text-nowrap" disabled={saving || types.length === 0}>
              <Plus size={18} /> {saving ? 'Adding...' : 'Add category'}
            </Button>
          </div>
          <fieldset className="mt-3">
            <legend className="form-label fw-bold small text-uppercase float-none mb-1">Its designs can be made in</legend>
            {coverTypes.map((type) => (
              <Form.Check
                key={type}
                inline
                type="checkbox"
                id={`new-category-${coverTypeSlug(type)}`}
                label={coverTypeName(type)}
                className="fw-semibold"
                checked={types.includes(type)}
                onChange={() => setTypes((prev) => toggled(prev, type))}
              />
            ))}
            <p className="small mb-0" aria-live="polite">
              {types.length === 0
                ? <span className="text-danger fw-semibold">Tick at least one cover type.</span>
                : <span className="text-secondary">Leave them all ticked unless its designs can only be made some ways (e.g. Transparent: Soft only).</span>}
            </p>
          </fieldset>
        </Form>

        <AdminTable columns={COLUMNS} empty={categories.length === 0} emptyText="No categories yet. Add the first one above.">
          {categories.map((c, i) => {
            const count = counts.get(c.id) || 0;
            const madeIn = c.coverTypes || coverTypes;
            const saving = busy.has(c.id);
            return (
              <tr key={c.id}>
                <td className="fw-bold">
                  <InlineRename name={c.name} label={`category ${c.name}`} onSave={(n) => rename(c, n)} />
                  {c.coverTypes && <div className="small text-secondary fw-normal">Its designs come as {coverTypeList(c.coverTypes)} only</div>}
                </td>
                <td>
                  <Link to={`/shop?style=${c.slug}`} target="_blank" rel="noopener noreferrer" className="small">
                    /shop?style={c.slug}
                  </Link>
                </td>
                <td>{productsLoaded ? count : '…'}</td>
                {coverTypes.map((type) => {
                  const on = madeIn.includes(type);
                  return (
                    <td key={type}>
                      <Form.Check
                        type="switch"
                        id={`category-${c.id}-${coverTypeSlug(type)}`}
                        aria-label={`${c.name} designs: ${coverTypeName(type)} cover`}
                        className="admin-switch mb-0"
                        checked={on}
                        disabled={saving || (on && madeIn.length === 1)}
                        onChange={() => toggleType(c, type)}
                      />
                    </td>
                  );
                })}
                <td className="text-end text-nowrap">
                  <Button size="sm" variant="ink-outline" className="me-1" aria-label={`Move ${c.name} up`} disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp size={14} /></Button>
                  <Button size="sm" variant="ink-outline" className="me-2" aria-label={`Move ${c.name} down`} disabled={i === categories.length - 1} onClick={() => move(i, 1)}><ArrowDown size={14} /></Button>
                  <Button
                    size="sm"
                    variant="outline-danger"
                    aria-label={`Delete ${c.name}`}
                    onClick={() => setConfirm({ show: true, category: c, count })}
                  >
                    <Trash2 size={14} />
                  </Button>
                </td>
              </tr>
            );
          })}
        </AdminTable>
      </>
    );
  }

  return (
    <div>
      <h1 className="section-title-sm fw-bold mb-2">Categories</h1>
      <p className="text-secondary mb-2">
        Shoppers filter the Shop by these, listed in this order. To put a product in categories, edit it on the{' '}
        <Link to="/admin/products">Products</Link> page (or tick several there and use “Add to category”).
        A product can be in as many as you like. Renaming a category also changes its Shop link.
      </p>
      <p className="text-secondary mb-4">
        The Glass / Hard / Soft switches say how a category&apos;s designs can be made. Switch off a type and every
        design in the category stops being sold that way (e.g. Transparent: Soft only). A design in several
        categories gets only the types all of them allow.
      </p>

      {error && <Alert variant="danger" dismissible onClose={clearError} className="fw-bold">{error}</Alert>}
      {content}

      <ConfirmDeleteModal
        show={confirm.show}
        title="Delete category"
        busy={deleting}
        onCancel={closeConfirm}
        onConfirm={confirmDelete}
      >
        Delete <strong>{confirm.category?.name}</strong>?{' '}
        {confirm.count > 0
          ? `It will be taken off its ${pluralize(confirm.count, 'product')}. The products stay in the shop.`
          : 'No products are in it.'}
      </ConfirmDeleteModal>
    </div>
  );
};

export default AdminCategories;
