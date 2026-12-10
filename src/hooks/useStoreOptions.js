import { useCallback, useMemo } from 'react';
import { useSelector } from 'react-redux';
import { selectCategories, selectPhones } from '../store/optionsSlice';

// The phones shoppers can pick, grouped by brand: { brands, byBrand: { Apple: [{ id, name, coverTypes }] }, count }
export const usePhones = () => useSelector(selectPhones);

// Design categories: [{ id, name, slug }]
export const useCategories = () => useSelector(selectCategories);

// True once the admin's phone list has loaded (or failed to, leaving the default list)
export const useOptionsLoaded = () => useSelector((state) => state.options.loaded);

// linkFor('transparent', '/search?s=transparent'): the Shop filtered to that category while it
// exists, otherwise the fallback link
export const useCategoryLink = () => {
  const categories = useCategories();
  return useCallback(
    (slug, fallback) => (slug && categories.some((c) => c.slug === slug) ? `/shop?style=${slug}` : fallback),
    [categories],
  );
};

// Prices, shipping and the announcement bar, as the admin set them in Settings:
// { coverPrices, shippingFee, freeShippingOver, announcements, homeCategoryIds, lowestPrice }
export const useStoreSettings = () => {
  const settings = useSelector((state) => state.options.settings);
  return useMemo(
    () => ({ ...settings, lowestPrice: Math.min(...Object.values(settings.coverPrices)) }),
    [settings],
  );
};

// Coupons the cart offers: [{ code, type, value, minOrder, label }]
export const useCartOffers = () => useSelector((state) => state.options.offers);
