import { Container } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { Flame } from 'lucide-react';

// Intro card on a dotted background
export default function AboutHero() {
  return (
    <div className="about-hero-bg py-4 py-md-5">
      <Container>
        <div className="about-hero-card" data-reveal="zoom">
          <h1 className="about-hero-title fw-bold">
            We don't just<br />
            <span className="about-protect-text font-accent text-pink">Protect</span> Phones.<br />
            We <span className="text-teal">Style</span> Them.
          </h1>
          <p className="about-hero-sub">
            Welcome to CoverMania. The ultimate destination for premium cases, bridging the gap between bold streetwear aesthetics and military-grade tech armor.
          </p>
          <Link to="/shop" className="btn-shop-drop">
            Shop The Drop <span className="btn-shop-drop-icon"><Flame size={14} fill="currentColor" /></span>
          </Link>
        </div>
      </Container>
    </div>
  );
}
