import React from 'react';
import { Container } from 'react-bootstrap';

const TermsConditions = () => {
  return (
    <Container className="py-5" style={{ maxWidth: '800px' }}>
      <h1 className="fw-bold mb-4 text-uppercase" data-reveal>Terms & Conditions</h1>
      <div className="text-secondary lh-lg" data-reveal-stagger data-reveal-delay="120">
        <p>Welcome to CoverMania!</p>
        <p>These terms and conditions outline the rules and regulations for the use of CoverMania's Website, located at covermania.in.</p>
        
        <h5 className="fw-bold text-dark mt-4">1. Acceptance of Terms</h5>
        <p>By accessing this website we assume you accept these terms and conditions. Do not continue to use CoverMania if you do not agree to take all of the terms and conditions stated on this page.</p>

        <h5 className="fw-bold text-dark mt-4">2. Intellectual Property Rights</h5>
        <p>Other than the content you own, under these Terms, CoverMania and/or its licensors own all the intellectual property rights and materials contained in this Website.</p>

        <h5 className="fw-bold text-dark mt-4">3. Custom Designs</h5>
        <p>Any custom artwork requested via our free design service remains the intellectual property of the original creator or CoverMania, depending on the submission agreement.</p>
      </div>
    </Container>
  );
};

export default TermsConditions;
