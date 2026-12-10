import { Container } from 'react-bootstrap';
import { useStoreSettings } from '../hooks/useStoreOptions';

const ShippingPolicy = () => {
  const { freeShippingOver, shippingFee } = useStoreSettings();
  return (
    <Container className="py-5" style={{ maxWidth: '800px' }}>
      <h1 className="fw-bold mb-4 text-uppercase" data-reveal>Shipping Policy</h1>
      <div className="text-secondary lh-lg" data-reveal-stagger data-reveal-delay="120">
        <h5 className="fw-bold text-dark mt-4">Processing Time</h5>
        <p>All orders are processed within 1-2 business days. Orders are not shipped or delivered on weekends or holidays. Please note that customized items might take an additional day for processing.</p>
        
        <h5 className="fw-bold text-dark mt-4">Shipping Rates & Delivery Estimates</h5>
        <p>Shipping charges for your order will be calculated and displayed at checkout.</p>
        <ul>
          <li><strong>Standard Shipping:</strong> 3-7 business days, ₹{shippingFee}.</li>
          <li><strong>Free Shipping:</strong> Available on all orders over ₹{freeShippingOver}.</li>
        </ul>
        
        <h5 className="fw-bold text-dark mt-4">Shipment Confirmation & Order Tracking</h5>
        <p>You will receive a Shipment Confirmation email once your order has shipped containing your tracking number(s). The tracking number will be active within 24 hours.</p>
      </div>
    </Container>
  );
};

export default ShippingPolicy;
