import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  applyShopFilters, readShopFilters, phoneLabel, productLinkQuery, coverTypeName, coverTypesFor,
  FILTER_GROUPS, CLEAR_ALL_PARAMS,
} from '../utils/shopFilters';
import { useCategories, usePhones } from './useStoreOptions';

// All Shop filter state lives in the URL, so header/home links, back/forward and shared links just work.
// Returns the validated filters, the filtered + sorted products with per-option counts, the phone and
// category lists the options come from, and setters.
export default function useShopFilters(products) {
  const [params, setParams] = useSearchParams();
  const query = params.toString();
  const phones = usePhones();
  const categories = useCategories();

  // `params` is a new object on every render; the query string is the stable key
  const filters = useMemo(
    () => readShopFilters(new URLSearchParams(query), phones, categories),
    [query, phones, categories],
  );

  const results = useMemo(() => applyShopFilters(products, filters, categories, phones), [products, filters, categories, phones]);

  // { key: 'value' | '' } -> set or remove each param; replace so filter taps don't flood history
  const update = useCallback((changes) => {
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      Object.entries(changes).forEach(([key, value]) => (value ? next.set(key, value) : next.delete(key)));
      return next;
    }, { replace: true });
  }, [setParams]);

  // clear() clears everything, clear('style') one group
  const clear = useCallback((group) => update(group ? FILTER_GROUPS[group].params : CLEAR_ALL_PARAMS), [update]);

  const derived = useMemo(() => {
    const { brand, model, coverType, style, offer } = filters;
    const phone = phoneLabel(brand, model);
    const typeName = coverType ? coverTypeName(coverType) : '';
    // What each group currently shows, e.g. { phone: 'Apple iPhone 15', style: 'Anime' }
    const groupValues = { phone, type: typeName, style: style?.name || '', offers: offer?.label || '' };
    return {
      phone,
      typeName,
      groupValues,
      // Cover types the chosen model can be made in (all of them until a model is chosen)
      availableTypes: coverTypesFor(phones, brand, model),
      active: Object.entries(groupValues).filter(([, label]) => label).map(([key, label]) => ({ key, label })),
      linkQuery: productLinkQuery({ brand, model, coverType }),
    };
  }, [filters, phones]);

  // One stable object, so memoised children (FilterPanel) only re-render when something changed
  return useMemo(
    () => ({ ...filters, ...derived, ...results, phones, categories, update, clear }),
    [filters, derived, results, phones, categories, update, clear],
  );
}
