import { Button } from 'react-bootstrap';
import { ShieldCheck } from 'lucide-react';

// The pay button and what happens when it's pressed
export default function RazorpayPayCard({ label, disabled, onPay }) {
  return (
    <div className="order-card">
      <h6 className="fw-bold text-uppercase mb-3 d-flex align-items-center gap-2">
        <ShieldCheck size={18} className="checkout-good" /> Secure Payment via Razorpay
      </h6>
      <p className="text-secondary fw-medium mb-4">
        You'll be redirected to Razorpay's secure checkout to pay by card, UPI, netbanking, or wallet.
      </p>
      <div className="d-grid">
        <Button className="btn-primary-custom checkout-pay-btn" size="lg" onClick={onPay} disabled={disabled}>
          {label}
        </Button>
      </div>
    </div>
  );
}
