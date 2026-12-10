import { Button, Col, Container, Row } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { ArrowRight, Crosshair, Palette, ShieldCheck, Sparkles, Truck } from 'lucide-react';
import { usePhones, useStoreSettings } from '../../hooks/useStoreOptions';
import CollectionRail from './CollectionRail';

const perks = (modelCount, freeShippingOver) => [
  { icon: Truck, tint: 'var(--cm-teal-50)', title: 'Fast Shipping', text: `Free over ₹${freeShippingOver}` },
  { icon: ShieldCheck, tint: 'var(--cm-pink-50)', title: 'Premium Quality', text: 'Long-lasting prints' },
  { icon: Palette, tint: 'var(--cm-sun-50)', title: 'Custom Cases', text: 'Free customisation' },
  { icon: Crosshair, tint: 'var(--cm-lilac-50)', title: 'Exact Fit', text: `${modelCount}+ phone models` },
];

// Hero: headline, perks and calls to action beside the product photo, then the collection rail
export default function HomeHero({ designCount, photoFor }) {
  const phones = usePhones();
  const { freeShippingOver, lowestPrice } = useStoreSettings();
  return (
    <section className="hm-hero">
      <Container>
        <Row className="align-items-center gy-5 gx-lg-5">
          <Col lg={6}>
            <p className="hm-eyebrow" data-reveal="fade">Mobile covers that match your style</p>
            <h1 className="hm-hero-title" data-reveal data-reveal-delay="80">
              Mobile Covers &amp; Phone Cases Online <span className="hm-highlight">in India</span>
            </h1>
            <p className="hm-hero-lead mb-4" data-reveal data-reveal-delay="160">
              Trendy, durable and uniquely you. Explore {designCount} designs for every major phone brand, with free customisation.
            </p>

            <Row as="ul" xs={2} className="hm-perks list-unstyled gx-3 gy-3 mb-4 pb-sm-2" data-reveal-stagger data-reveal-delay="240">
              {perks(phones.count, freeShippingOver).map((perk) => {
                const Icon = perk.icon;
                return (
                  <Col as="li" key={perk.title} className="d-flex align-items-center gap-2 gap-sm-3">
                    <span className="hm-perk-icon" style={{ '--tint': perk.tint }}><Icon size={19} strokeWidth={2.2} /></span>
                    <span className="min-w-0">
                      <strong className="hm-perk-title d-block">{perk.title}</strong>
                      <span className="hm-perk-text d-block">{perk.text}</span>
                    </span>
                  </Col>
                );
              })}
            </Row>

            <div className="d-grid d-sm-flex gap-3" data-reveal data-reveal-delay="360">
              <Button as={Link} to="/shop" variant="ink" className="btn-offset">
                Shop Now <ArrowRight className="btn-arrow ms-1" size={18} strokeWidth={2.5} />
              </Button>
              <Button href="#styles" variant="ink-outline" className="btn-offset">Explore Collections</Button>
            </div>
          </Col>

          <Col lg={6}>
            <div className="hm-hero-visual" data-reveal="right" data-reveal-delay="200">
              <div className="hm-hero-frame">
                <img
                  src="/home/hero-display.webp"
                  alt="Floral, heart and anime printed CoverMania phone cases on display"
                  width="1484"
                  height="1060"
                  fetchPriority="high"
                  className="d-block"
                />
              </div>
              <div className="hm-sticker-price bg-sun" aria-hidden="true">
                <small>From</small>
                <strong>₹{lowestPrice}</strong>
              </div>
              <div className="hm-sticker-tag d-inline-flex align-items-center gap-2 bg-white rounded-pill fw-bold">
                <Sparkles className="text-pink" size={16} strokeWidth={2.4} /> {designCount} designs · {phones.brands.length} brands
              </div>
            </div>
          </Col>
        </Row>
      </Container>

      <CollectionRail photoFor={photoFor} />
    </section>
  );
}
