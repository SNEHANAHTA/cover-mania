import { useCallback, useMemo, useState } from 'react';
import { Button, Col, Form, Row } from 'react-bootstrap';
import { Plus, Search } from 'lucide-react';
import AdminProductsTable from '../../components/admin/AdminProductsTable';
import DeleteProductModal from '../../components/admin/DeleteProductModal';
import ProductBulkBar from '../../components/admin/ProductBulkBar';
import ProductFormModal from '../../components/admin/ProductFormModal';
import useAdminProductForm from '../../hooks/useAdminProductForm';
import useAdminProducts from '../../hooks/useAdminProducts';
import { useCategories, useStoreSettings } from '../../hooks/useStoreOptions';
import { pluralize } from '../../utils/format';
import { nextSku, skuKey } from '../../utils/sku';

const SHOW_OPTIONS = [
  { value: '', label: 'All products' },
  { value: 'topDrop', label: 'Top Drops' },
  { value: 'discount', label: 'With a discount' },
  { value: 'ownPrices', label: 'With own prices' },
];

const matchesShow = (p, show) => {
  if (show === 'topDrop') return p.isTopDrop;
  if (show === 'discount') return Boolean(p.discount);
  if (show === 'ownPrices') return Object.keys(p.coverPrices || {}).length > 0;
  return true;
};

const AdminProducts = () => {
  const { products, loading, loaded, saving, saveError, saveProduct, deleteProduct, bulkUpdate } = useAdminProducts();
  // The SKU a new product gets: one more than the highest in use (empty until the catalogue has loaded)
  const newSku = useMemo(() => (loaded ? nextSku(products.map((p) => p.sku)) : ''), [loaded, products]);
  const form = useAdminProductForm(saveProduct, newSku);
  // Another product already using the SKU typed in the form (the server checks again on save)
  const skuOwners = useMemo(() => new Map(products.filter((p) => p.sku).map((p) => [skuKey(p.sku), p])), [products]);
  const skuOwner = skuOwners.get(skuKey(form.values.sku));
  const skuTakenBy = skuOwner && skuOwner.id !== form.editingId ? skuOwner.title : '';
  const [deleteTarget, setDeleteTarget] = useState(null);
  const categories = useCategories();
  const { coverPrices } = useStoreSettings();
  const categoryNames = useMemo(() => new Map(categories.map((c) => [c.id, c.name])), [categories]);
  // Every tag in use, most used first, offered while typing tags in the product form
  const tagSuggestions = useMemo(() => {
    const counts = new Map();
    for (const p of products) for (const tag of p.tags || []) counts.set(tag, (counts.get(tag) || 0) + 1);
    return [...counts.keys()].sort((a, b) => counts.get(b) - counts.get(a) || a.localeCompare(b));
  }, [products]);

  // Filters: text (title or SKU), category ('none' = no category) and a quick "show" choice
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [show, setShow] = useState('');
  const shown = useMemo(() => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    return products.filter((p) => {
      const ids = p.categoryIds || [];
      if (category === 'none' ? ids.length > 0 : category && !ids.includes(Number(category))) return false;
      if (!matchesShow(p, show)) return false;
      const text = `${p.title} ${p.sku || ''}`.toLowerCase();
      return words.every((w) => text.includes(w));
    });
  }, [products, query, category, show]);

  // Ticked products (only ones still in the catalogue count)
  const [selected, setSelected] = useState(() => new Set());
  const selectedIds = useMemo(() => products.filter((p) => selected.has(p.id)).map((p) => p.id), [products, selected]);
  const toggle = useCallback((id) => setSelected((prev) => {
    const next = new Set(prev);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    return next;
  }), []);
  const toggleAll = useCallback((on) => setSelected((prev) => {
    const next = new Set(prev);
    for (const p of shown) {
      if (on) next.add(p.id);
      else next.delete(p.id);
    }
    return next;
  }), [shown]);

  const applyBulk = async (change) => {
    const error = await bulkUpdate({ ...change, ids: selectedIds });
    if (!error && change.action === 'delete') setSelected(new Set());
    return error;
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    await deleteProduct(deleteTarget.id);
    setDeleteTarget(null);
  };

  const filtering = Boolean(query || category || show);

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-4">
        <h1 className="section-title-sm fw-bold mb-0">Products</h1>
        <Button className="btn-primary-custom d-inline-flex align-items-center gap-2" onClick={form.openCreate}>
          <Plus size={18} /> Add Product
        </Button>
      </div>

      <Form className="order-card mb-3" role="search" aria-label="Filter products" onSubmit={(e) => e.preventDefault()}>
        <Row className="g-2 align-items-end">
          <Col lg={6}>
            <Form.Label htmlFor="product-search" className="small fw-bold text-uppercase">Search</Form.Label>
            <div className="position-relative">
              <Search size={16} className="admin-search-icon" aria-hidden="true" />
              <Form.Control id="product-search" className="customizer-select admin-search-input" placeholder="Title or SKU" value={query} onChange={(e) => setQuery(e.target.value)} />
            </div>
          </Col>
          <Col sm={6} lg={3}>
            <Form.Label htmlFor="product-category" className="small fw-bold text-uppercase">Category</Form.Label>
            <Form.Select id="product-category" className="custom-brutalist-select" value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="">Any category</option>
              <option value="none">No category</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Form.Select>
          </Col>
          <Col sm={6} lg={3}>
            <Form.Label htmlFor="product-show" className="small fw-bold text-uppercase">Show</Form.Label>
            <Form.Select id="product-show" className="custom-brutalist-select" value={show} onChange={(e) => setShow(e.target.value)}>
              {SHOW_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </Form.Select>
          </Col>
        </Row>
        <p className="small fw-bold mt-3 mb-0" aria-live="polite">
          {filtering ? `${pluralize(shown.length, 'product')} of ${products.length}` : pluralize(products.length, 'product')}
        </p>
      </Form>

      {selectedIds.length > 0 && (
        <ProductBulkBar count={selectedIds.length} categories={categories} onApply={applyBulk} onClear={() => setSelected(new Set())} />
      )}

      <AdminProductsTable
        products={shown}
        categoryNames={categoryNames}
        loading={loading && !products.length}
        emptyText={products.length ? 'No products match these filters.' : 'No products yet.'}
        selected={selected}
        onToggle={toggle}
        onToggleAll={toggleAll}
        onEdit={form.openEdit}
        onDelete={setDeleteTarget}
      />

      <ProductFormModal
        show={form.show}
        isEditing={form.isEditing}
        values={form.values}
        categories={categories}
        storePrices={coverPrices}
        tagSuggestions={tagSuggestions}
        skuTakenBy={skuTakenBy}
        saving={saving}
        error={saveError}
        onChange={form.setField}
        onSubmit={form.submit}
        onHide={form.close}
      />
      <DeleteProductModal product={deleteTarget} onCancel={() => setDeleteTarget(null)} onConfirm={confirmDelete} />
    </div>
  );
};

export default AdminProducts;
