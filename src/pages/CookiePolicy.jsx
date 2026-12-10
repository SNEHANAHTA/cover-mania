import React from 'react';
import { Container } from 'react-bootstrap';

const CookiePolicy = () => {
  return (
    <Container className="py-5" style={{ maxWidth: '800px' }}>
      <h1 className="fw-bold mb-4 text-uppercase" data-reveal>Cookie Policy</h1>
      <div className="text-secondary lh-lg" data-reveal-stagger data-reveal-delay="120">
        <p>This Cookie policy explains how CoverMania uses cookies and similar technologies to recognize you when you visit our website.</p>
        
        <h5 className="fw-bold text-dark mt-4">What are cookies?</h5>
        <p>Cookies are small data files that are placed on your computer or mobile device when you visit a website. Cookies are widely used by website owners in order to make their websites work, or to work more efficiently, as well as to provide reporting information.</p>

        <h5 className="fw-bold text-dark mt-4">Why do we use cookies?</h5>
        <p>We use first-party and third-party cookies for several reasons. Some cookies are required for technical reasons in order for our Website to operate (like managing your shopping cart). We also use cookies to track and target the interests of our users to enhance the experience on our Website.</p>
      </div>
    </Container>
  );
};

export default CookiePolicy;
