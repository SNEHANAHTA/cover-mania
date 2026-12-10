import { useSelector } from 'react-redux';

// Dashboard figures. The admin sidebar reloads them every time the admin opens a page.
export default function useAdminStats() {
  const stats = useSelector((state) => state.admin.stats);
  const loading = useSelector((state) => state.admin.statsLoading);
  return { stats, loading };
}
