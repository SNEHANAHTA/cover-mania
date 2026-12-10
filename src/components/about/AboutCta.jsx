import { Container } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { Activity, ArrowRight, Target } from 'lucide-react';

// Closing "Explore Collection" band
export default function AboutCta() {
  return (
    <div className="about-cta-band">
      <Container className="d-flex align-items-center justify-content-between flex-wrap gap-4" data-reveal>
        <div>
          <Activity size={28} className="text-teal mb-2" />
          <h2 className="text-white fw-bold mb-0">
            Ready To Upgrade Your Phone's <span className="text-sun">Style?</span>
          </h2>
          <Link to="/shop" className="btn btn-primary-custom mt-3">
            Explore Collection <ArrowRight size={16} />
          </Link>
        </div>
        <Target size={60} className="text-teal d-none d-md-block" />
      </Container>
    </div>
  );
}
