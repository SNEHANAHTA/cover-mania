import { Button, Col, Container, Row } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';

// Shown on the payment page once the server has verified the payment
export default function OrderConfirmed({ orderNumber, onContinueShopping }) {
  return (
    <div className="checkout-page">
      <Container className="checkout-confirm py-5">
        <Row className="checkout-confirm-row justify-content-center align-items-center">
          <Col md={7} lg={5}>
            <div className="order-card text-center">
              <CheckCircle2 size={56} className="checkout-good mb-3" />
              <h2 className="fw-bold mb-2">Order Confirmed!</h2>
              <p className="text-secondary fw-medium mb-1">Order Number</p>
              <p className="fw-bold fs-5 mb-4">{orderNumber}</p>
              <p className="fw-medium mb-4">We've received your payment and your order is being processed. You can track it anytime from your account.</p>
              <div className="d-grid gap-2">
                <Link to="/account" className="btn btn-primary-custom">View My Orders</Link>
                <Button variant="outline-dark" onClick={onContinueShopping}>Continue Shopping</Button>
              </div>
            </div>
          </Col>
        </Row>
      </Container>
    </div>
  );
}
