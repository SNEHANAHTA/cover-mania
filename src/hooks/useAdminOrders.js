import { useCallback, useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchAdminOrders, updateOrderStatus } from '../store/adminSlice';
import { filterOrders } from '../utils/adminOrders';

export const EMPTY_ORDER_FILTERS = { query: '', status: '', from: '', to: '' };

// Every order for the admin orders pages, refreshed each time a page opens, plus the list's filters
export default function useAdminOrders() {
  const dispatch = useDispatch();
  const orders = useSelector((state) => state.admin.orders);
  const loading = useSelector((state) => state.admin.ordersLoading);
  const error = useSelector((state) => state.admin.error);
  const [filters, setFilters] = useState(EMPTY_ORDER_FILTERS);

  useEffect(() => {
    dispatch(fetchAdminOrders());
  }, [dispatch]);

  // Stable, so a status change only re-renders the memoised row of the order that changed
  const changeStatus = useCallback((orderId, status) => {
    dispatch(updateOrderStatus({ orderId, status }));
  }, [dispatch]);

  const setFilter = useCallback((name, value) => setFilters((f) => ({ ...f, [name]: value })), []);
  const clearFilters = useCallback(() => setFilters(EMPTY_ORDER_FILTERS), []);
  const filtered = useMemo(() => filterOrders(orders, filters), [orders, filters]);
  const filtering = Object.values(filters).some(Boolean);

  return { orders, filtered, loading, error, changeStatus, filters, setFilter, clearFilters, filtering };
}
