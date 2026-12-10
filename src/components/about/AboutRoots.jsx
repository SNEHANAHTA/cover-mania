import { Col, Container, Row } from 'react-bootstrap';
import { Link } from 'react-router-dom';

// Brand story next to the gradient "Level up" panel
export default function AboutRoots() {
  return (
    <Container className="py-4 py-md-5">
      <Row className="align-items-center gy-4">
        <Col lg={6} data-reveal="left">
          <h2 className="section-title fw-bold text-white mb-3">
            Our <span className="font-accent text-sun">Roots</span>
          </h2>
          <h3 className="about-roots-tagline fw-bold text-uppercase text-pink mb-3 mb-md-4">
            Based In India. Built To Disrupt.
          </h3>
          <p className="text-white-50 fw-medium mb-3">
            CoverMania was established to solve a clear problem: the phone cover market was drowning in basic, boring designs and overpriced "premium" options that lacked soul.
          </p>
          <p className="text-white-50 fw-medium mb-0">
            We decided to change the narrative. We focus on a holy trinity: <strong className="text-white">Style + Quality + Affordability</strong>. Bringing hype-culture to your daily <span className="text-teal">tech gear</span> without compromising on elite durability.
          </p>
        </Col>
        <Col lg={6} data-reveal="right" data-reveal-delay="150">
          <div className="about-roots-visual">
            <div className="hero-visual-graphic">
              <div className="hero-visual-badge">Level Up Your Tech Game</div>
              <div className="hero-visual-caption">Streetwear Inspired // Premium Protection</div>
              <Link to="/shop" className="btn btn-dark">Shop Now</Link>
            </div>
          </div>
        </Col>
      </Row>
    </Container>
  );
}
