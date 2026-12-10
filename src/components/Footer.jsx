import React from 'react';
import { Container, Row, Col } from 'react-bootstrap';
import { Link } from 'react-router-dom';

const Footer = () => {
  return (
    <footer className="footer-custom py-5 text-white">
      <Container>
        <Row className="gy-5" data-reveal-stagger>
          {/* About Column */}
          <Col lg={4} md={6}>
            <img src="/logo.png" alt="CoverMania" className="logo-footer" />
            <p className="small text-white-50 lh-lg pe-lg-4">
              CoverMania is your destination for trendy and protective mobile covers. Explore high-quality phone cases for iPhone, Samsung, OnePlus, Vivo, Oppo and more.
            </p>
            <div className="mt-3">
              <p className="small text-white-50 mb-1">Roop Nagar 1st, Pal Road, Jodhpur</p>
              <a href="mailto:info@covermania.in" className="small text-white-50 d-block">info@covermania.in</a>
            </div>
          </Col>

          {/* Pages Column */}
          <Col lg={3} md={6} className="ps-lg-5">
            <h5 className="fw-bold mb-4 text-uppercase footer-heading">Pages</h5>
            <ul className="list-unstyled">
              <li className="mb-2"><Link to="/refund" className="small text-white-50 text-decoration-none footer-link">Refund Policy & Return Policy</Link></li>
              <li className="mb-2"><Link to="/shipping" className="small text-white-50 text-decoration-none footer-link">Shipping Policy</Link></li>
              <li className="mb-2"><Link to="/terms" className="small text-white-50 text-decoration-none footer-link">Terms & Conditions</Link></li>
              <li className="mb-2"><Link to="/cookie" className="small text-white-50 text-decoration-none footer-link">Cookie Policy</Link></li>
              <li className="mb-2"><Link to="/contact" className="small text-white-50 text-decoration-none footer-link">Contact Us</Link></li>
            </ul>
          </Col>

          {/* Newsletter Column */}
          <Col lg={5} md={12}>
            <h5 className="fw-bold mb-4 text-uppercase footer-heading">Newsletter</h5>
            <p className="small text-white-50 mb-3">Subscribe to our Newsletter to be updated. We promise not to spam.</p>
            <div className="d-flex gap-2">
              <input
                type="email"
                className="form-control min-w-0 bg-transparent border-2 text-white rounded-0"
                placeholder="Email Address" 
                style={{borderColor: 'rgba(255,255,255,0.3)'}}
              />
              <button className="btn btn-primary-custom" style={{whiteSpace: 'nowrap'}}>Subscribe</button>
            </div>
          </Col>
        </Row>

        <hr className="mt-5 mb-4" style={{borderColor: 'rgba(255,255,255,0.15)'}} />

        <div className="d-flex flex-column flex-md-row justify-content-between align-items-center gap-3">
          <p className="small text-white-50 mb-0 text-center">
            Copyright © 2025 CoverMania. All Rights Reserved
          </p>
          <div className="d-flex gap-3">
            <a href="https://www.facebook.com/profile.php?id=61586430767173" target="_blank" rel="noopener noreferrer" className="footer-social-icon">
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/></svg>
            </a>
            <a href="https://www.instagram.com/covermania.in" target="_blank" rel="noopener noreferrer" className="footer-social-icon">
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="2" width="20" height="20" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/></svg>
            </a>
          </div>
        </div>
      </Container>
    </footer>
  );
};

export default Footer;
