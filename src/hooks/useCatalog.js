import { useCallback, useMemo } from 'react';
import { useSelector } from 'react-redux';

// Products with a real photo (skips rows added in the admin without one)
const hasPhoto = (p) => (p.images?.length ?? 0) > 0 || (p.image || '').startsWith('/');

// The small (thumb) copy of a product's first photo
export const photoOf = (product) => product?.images?.[0]?.thumb || product?.images?.[0]?.src || product?.image || '';

// Catalogue helpers for showcase pages (Home).
// photoFor({ pick, categoryId, match }) returns the photo of product `pick`, or, if that product is gone,
// of the first product in category `categoryId`, or of the first one whose title contains `match`.
export default function useCatalog() {
  const { items, loaded } = useSelector((state) => state.products);
  const catalog = useMemo(() => items.filter(hasPhoto), [items]);
  const byId = useMemo(() => new Map(catalog.map((p) => [p.id, p])), [catalog]);

  const photoFor = useCallback(
    ({ pick, categoryId, match }) => photoOf(
      byId.get(pick)
      || (categoryId && catalog.find((p) => p.categoryIds?.includes(categoryId)))
      || (match && catalog.find((p) => p.title.toLowerCase().includes(match))),
    ),
    [byId, catalog],
  );

  // "100+" style count; "100+" until the catalogue has loaded
  const designCount = loaded && catalog.length
    ? `${catalog.length >= 20 ? Math.floor(catalog.length / 10) * 10 : catalog.length}+`
    : '100+';

  return { catalog, loaded, photoFor, designCount };
}
