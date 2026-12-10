import { useCallback, useEffect, useState } from 'react';
import { useSelector } from 'react-redux';

const EMPTY = { reviews: [], count: 0, average: 0 };

// A product's approved reviews, and submit(form) for a new one (it waits for the admin's approval).
// submit resolves to '' on success or the error message.
export default function useProductReviews(productId) {
  const token = useSelector((state) => state.auth.token);
  const [data, setData] = useState({ productId: null, ...EMPTY });

  useEffect(() => {
    if (!productId) return undefined;
    let cancelled = false;
    fetch(`/api/products/${encodeURIComponent(productId)}/reviews`)
      .then((r) => (r.ok ? r.json() : EMPTY))
      .catch(() => EMPTY)
      .then((result) => { if (!cancelled) setData({ productId, ...result }); });
    return () => { cancelled = true; };
  }, [productId]);

  const submit = useCallback(async (form) => {
    try {
      const response = await fetch(`/api/products/${encodeURIComponent(productId)}/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify(form),
      });
      const result = await response.json().catch(() => ({}));
      return response.ok ? '' : result.error || 'Could not send your review. Please try again.';
    } catch {
      return 'Could not send your review. Please try again.';
    }
  }, [productId, token]);

  // Another product's reviews never show while this one's load
  const current = data.productId === productId ? data : EMPTY;
  return { ...current, loaded: data.productId === productId, submit };
}
