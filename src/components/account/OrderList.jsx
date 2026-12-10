import { Stack } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { Package } from 'lucide-react';
import OrderCard from './OrderCard';

// "My Orders" tab: loading text, an empty state, or one card per order
export default function OrderList() {
  const orders = useSelector((state) => state.orders.items);
  const loading = useSelector((state) => state.orders.loading);

  if (loading) return <p className="fw-bold mt-4">Loading orders...</p>;

  if (orders.length === 0) {
    return (
      <div className="text-center py-5">
        <Package size={48} className="mb-3 opacity-25" />
        <p className="fw-bold mb-1">No orders yet.</p>
        <p className="text-secondary mb-4">When you place an order, it'll show up here so you can track it.</p>
        <Link to="/shop" className="btn btn-primary-custom">Start Shopping</Link>
      </div>
    );
  }

  return (
    <Stack gap={4} className="mt-3">
      {orders.map((order) => <OrderCard key={order.id} order={order} />)}
    </Stack>
  );
}
