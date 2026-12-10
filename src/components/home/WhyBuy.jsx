import { Col, Container, Row } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { BadgeIndianRupee, Crosshair, RotateCcw, Sparkles, ZoomIn } from 'lucide-react';
import SectionHead from './SectionHead';
import { useStoreSettings } from '../../hooks/useStoreOptions';

const REASONS = [
  { icon: Sparkles, tint: 'var(--clr-primary)', title: 'Unique Designs', text: 'Prints you won’t see everywhere, with new designs added regularly.' },
  { icon: Crosshair, tint: 'var(--clr-secondary)', title: 'Exact Fit', text: 'Accurate cut-outs for the camera, buttons and charging port.' },
  { icon: ZoomIn, tint: 'var(--clr-accent)', title: 'Print Quality', text: 'Close-up photos on every product page, so you see the print before you buy.' },
  {
    icon: BadgeIndianRupee, tint: '#c9b8ff', title: 'Fair Pricing',
    text: (low, high) => `Straightforward prices. Most designs are just ₹${low} to ₹${high}.`,
  },
  { icon: RotateCcw, tint: '#9fd3ff', title: 'Easy Returns', text: <>7-day returns on unused covers. <Link to="/refund">Read the policy</Link>.</> },
];

// Five reasons: 5 across on wide screens, 3 + 2 on tablets, icon-and-text rows on phones
export default function WhyBuy() {
  const { coverPrices } = useStoreSettings();
  const prices = Object.values(coverPrices);
  return (
    <section className="hm-section bg-cream">
      <Container>
        <SectionHead center eyebrow="The CoverMania promise" title="Why buy from CoverMania" />
        <Row as="ul" xs={1} md={3} xl={5} className="list-unstyled justify-content-center g-3 mb-0" data-reveal-stagger data-reveal-delay="80">
          {REASONS.map((reason) => {
            const Icon = reason.icon;
            return (
              <Col as="li" key={reason.title}>
                <div className="hm-why-item h-100">
                  <span className="hm-why-icon" style={{ '--tint': reason.tint }}><Icon size={22} strokeWidth={2.2} /></span>
                  <h3 className="hm-why-title mb-2">{reason.title}</h3>
                  <p className="hm-why-text mb-0">
                    {typeof reason.text === 'function' ? reason.text(Math.min(...prices), Math.max(...prices)) : reason.text}
                  </p>
                </div>
              </Col>
            );
          })}
        </Row>
      </Container>
    </section>
  );
}
