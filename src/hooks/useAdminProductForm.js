import { useCallback, useEffect, useRef, useState } from 'react';

const EMPTY_FORM = {
  title: '', sku: '', shortDescription: '', images: [], specs: [], discount: '', isTopDrop: false, categoryIds: [],
  // The Description tab's text (HTML from the editor; '' = the standard text) and the search tags
  descriptionHtml: '', tags: [],
  // This design's own price per cover type, as typed ('' = the store's price)
  coverPrices: {},
};

const pricesForForm = (prices = {}) =>
  Object.fromEntries(Object.entries(prices).map(([type, price]) => [type, String(price)]));

// State for the Add / Edit product modal. On submit it calls `save(id, values)` (id is null when
// adding), which resolves true on success and closes the modal. `nextSku` fills the SKU of a new
// product (and of an older one that has none). Closing only hides the modal:
// the values stay, so its title and fields don't change while it fades out.
export default function useAdminProductForm(save, nextSku = '') {
  const [show, setShow] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [values, setValues] = useState(EMPTY_FORM);
  // Read when a product is opened; a ref keeps openEdit stable for the memoised table
  const nextSkuRef = useRef(nextSku);
  useEffect(() => { nextSkuRef.current = nextSku; }, [nextSku]);

  const openCreate = () => {
    setEditingId(null);
    setValues({ ...EMPTY_FORM, sku: nextSkuRef.current });
    setShow(true);
  };

  // Stable, so the memoised products table isn't re-rendered while the form is open
  const openEdit = useCallback((product) => {
    setEditingId(product.id);
    setValues({
      title: product.title,
      sku: product.sku || nextSkuRef.current,
      shortDescription: product.shortDescription || '',
      descriptionHtml: product.descriptionHtml || '',
      tags: product.tags || [],
      // Older products only have the single `image`
      images: product.images?.length ? product.images : product.image ? [{ src: product.image }] : [],
      specs: product.specs || [],
      discount: product.discount || '',
      isTopDrop: product.isTopDrop,
      categoryIds: product.categoryIds || [],
      coverPrices: pricesForForm(product.coverPrices),
    });
    setShow(true);
  }, []);

  const close = () => setShow(false);

  // setField(name, value) or setField(name, (previous) => value)
  const setField = useCallback((name, value) => setValues((prev) => ({
    ...prev,
    [name]: typeof value === 'function' ? value(prev[name]) : value,
  })), []);

  const submit = async (event) => {
    event.preventDefault();
    if (await save(editingId, values)) setShow(false);
  };

  return { show, editingId, isEditing: Boolean(editingId), values, openCreate, openEdit, close, setField, submit };
}
