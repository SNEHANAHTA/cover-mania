import React from 'react';
import { Container } from 'react-bootstrap';

const RefundPolicy = () => {
  return (
    <Container className="py-5" style={{ maxWidth: '800px' }}>
      <h1 className="fw-bold mb-4 text-uppercase" data-reveal>Refund & Return Policy</h1>
      <div className="text-secondary lh-lg" data-reveal-stagger data-reveal-delay="120">
        <p>Thank you for shopping at CoverMania!</p>
        <h5 className="fw-bold text-dark mt-4">Returns</h5>
        <p>We accept returns within 7 days of delivery. To be eligible for a return, your item must be unused and in the same condition that you received it. It must also be in the original packaging.</p>
        
        <h5 className="fw-bold text-dark mt-4">Refunds</h5>
        <p>Once we receive your item, we will inspect it and notify you that we have received your returned item. If your return is approved, we will initiate a refund to your credit card (or original method of payment) within 5-7 business days.</p>
        
        <h5 className="fw-bold text-dark mt-4">Exceptions</h5>
        <p>Customized products are non-refundable unless there is a manufacturing defect or printing error on our end.</p>
        
        <h5 className="fw-bold text-dark mt-4">Contact Us</h5>
        <p>If you have any questions on how to return your item to us, contact us at info@covermania.in.</p>
      </div>
    </Container>
  );
};

export default RefundPolicy;
