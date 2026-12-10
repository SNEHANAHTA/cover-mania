import { useCallback, useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchOptions } from '../store/optionsSlice';

// Shared by the Phone Models and Categories admin pages. Reloads the lists when a page opens and
// runs admin changes, keeping the last error for the page to show.
// `ready` is false until the server's lists are in (the store shows a built-in phone list before
// that, which can't be edited).
export default function useAdminOptions() {
  const dispatch = useDispatch();
  const { fromServer, error: loadError } = useSelector((state) => state.options);
  const [error, setError] = useState(null);
  // Keys of the items with a change being saved, e.g. a model id
  const [busy, setBusy] = useState(() => new Set());

  useEffect(() => {
    dispatch(fetchOptions());
  }, [dispatch]);

  const retry = useCallback(() => dispatch(fetchOptions()), [dispatch]);
  const clearError = useCallback(() => setError(null), []);

  // Dispatches an admin thunk. Resolves to its result (the saved item, or the deleted id / brand),
  // or null if it failed. `key` marks an item busy meanwhile.
  const run = useCallback(async (action, key) => {
    const setBusyKey = (k, on) => setBusy((prev) => {
      const next = new Set(prev);
      if (on) next.add(k);
      else next.delete(k);
      return next;
    });
    setError(null);
    if (key !== undefined) setBusyKey(key, true);
    try {
      return await dispatch(action).unwrap();
    } catch (err) {
      setError(typeof err === 'string' ? err : 'Something went wrong. Please try again.');
      return null;
    } finally {
      if (key !== undefined) setBusyKey(key, false);
    }
  }, [dispatch]);

  return { ready: fromServer, loadError: fromServer ? null : loadError, retry, error, clearError, busy, run };
}
