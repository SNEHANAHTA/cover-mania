import { Col, Container, Row } from 'react-bootstrap';
import { Gem, Grid2x2, Heart, Smartphone } from 'lucide-react';
import StarSticker from './StarSticker';

// tone: card border and icon colour (.is-teal / .is-sun / .is-pink in About.css)
const FEATURES = [
  { title: 'Unique Designs', text: 'Sick of basic? So are we. Exclusive, in-house graphics created to let your personal vibe show.', icon: Grid2x2, tone: 'teal' },
  { title: 'Premium Quality', text: 'Built to survive the concrete jungle. High-grade materials offering maximum military-grade impact protection.', icon: Gem, tone: 'sun' },
  { title: 'Perfect Fit', text: 'Precision cutouts and tactile buttons. Meticulously tailored for a flawless hardware fit.', icon: Smartphone, tone: 'teal' },
  { title: 'Trend-Based Styles', text: 'Always evolving. Check out our limited Live Drops matching the latest sneaker and streetwear movements.', icon: Heart, tone: 'pink' },
];

// "Why Choose Us": four feature cards
export default function AboutFeatures() {
  return (
    <div className="py-4 py-md-5 position-relative">
      <StarSticker size={60} className="about-why-star" />
      <Container>
        <h2 className="section-title fw-bold text-center text-white mb-4 mb-md-5" data-reveal>
          Why Choose <span className="font-accent text-teal">Us</span>
        </h2>
        <Row className="gy-4" data-reveal-stagger data-reveal-delay="100">
          {FEATURES.map((feature) => {
            const Icon = feature.icon;
            return (
              <Col md={3} sm={6} key={feature.title}>
                <div className={`about-feature-card is-${feature.tone}`}>
                  <div className="about-feature-icon">
                    <Icon size={26} />
                  </div>
                  <h4 className="about-feature-title fw-bold text-white text-uppercase mb-2">{feature.title}</h4>
                  <p className="about-feature-text text-white-50 mb-0">{feature.text}</p>
                </div>
              </Col>
            );
          })}
        </Row>
      </Container>
    </div>
  );
}
