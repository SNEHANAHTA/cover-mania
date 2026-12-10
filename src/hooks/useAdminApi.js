import { useCallback, useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchAdminStats } from '../store/adminSlice';

// Calls /api/admin<path> with the admin's token. Resolves to the JSON answer; rejects with an Error
// carrying the server's message. `body` is sent as JSON, or as-is when it's a Blob/File (uploads).
// After any change the sidebar's counts (orders to ship, reviews waiting, unread messages) are refreshed.
export function useAdminRequest() {
  const dispatch = useDispatch();
  const token = useSelector((state) => state.auth.token);
  return useCallback(async (path, { method = 'GET', body } = {}) => {
    const isFile = typeof Blob !== 'undefined' && body instanceof Blob;
    const response = await fetch(`/api/admin${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(body !== undefined ? { 'Content-Type': isFile ? body.type || 'application/octet-stream' : 'application/json' } : {}),
      },
      body: body === undefined ? undefined : isFile ? body : JSON.stringify(body),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || 'Something went wrong. Please try again.');
    if (method !== 'GET') dispatch(fetchAdminStats());
    return data;
  }, [dispatch, token]);
}

// Loads /api/admin<path> when the page opens (and when `path` changes).
// Returns { data, setData, loading, error, reload }; data keeps the last answer while reloading.
export function useAdminResource(path) {
  const request = useAdminRequest();
  const [state, setState] = useState({ data: null, loading: true, error: '' });
  const latest = useRef(0);

  const reload = useCallback(async () => {
    const call = ++latest.current;
    setState((s) => ({ ...s, loading: true, error: '' }));
    try {
      const data = await request(path);
      if (call === latest.current) setState({ data, loading: false, error: '' });
    } catch (err) {
      if (call === latest.current) setState((s) => ({ ...s, loading: false, error: err.message }));
    }
  }, [request, path]);

  useEffect(() => {
    reload();
  }, [reload]);

  const setData = useCallback((update) => {
    setState((s) => ({ ...s, data: typeof update === 'function' ? update(s.data) : update }));
  }, []);

  return { ...state, setData, reload };
}
