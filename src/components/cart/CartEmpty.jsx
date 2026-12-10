import { Link } from 'react-router-dom';
import { ArrowRight, ShoppingBag } from 'lucide-react';

export default function CartEmpty() {
  return (
    <div className="cart-empty">
      <div className="cart-empty-icon"><ShoppingBag size={34} /></div>
      <h2>Your cart is empty</h2>
      <p>Looks like you haven&apos;t added anything yet. Find a design you love and make it yours.</p>
      <Link to="/shop" className="cart-checkout">Start Shopping <ArrowRight size={18} /></Link>
    </div>
  );
}
