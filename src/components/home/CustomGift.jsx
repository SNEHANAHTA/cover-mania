import { Button, Col, Container, Row } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { InstagramIcon } from '../product-details/PdpIcons';
import { INSTAGRAM_DM } from '../../utils/storeInfo';
import { useStoreSettings } from '../../hooks/useStoreOptions';

import ProductImage from '../ProductImage';
// Photo pinned to a panel, with a handwritten caption. Hidden where the panel is too narrow for
// text + photo: phones, and laptops where the two panels sit side by side (lg).
const Polaroid = ({ src, alt, caption }) => (
  <figure className="hm-polaroid m-0 d-none d-sm-block d-lg-none d-xl-block">
    {src && <ProductImage src={src} size="card" alt={alt} loading="lazy" className="d-block" />}
    <figcaption>{caption}</figcaption>
  </figure>
);

// Two panels: free custom cases (Instagram DM) and gift ideas
export default function CustomGift({ photoFor }) {
  const { lowestPrice } = useStoreSettings();
  return (
    <section className="hm-section pt-0">
      <Container>
        <Row className="g-4">
          <Col lg={6} data-reveal="left">
            <div className="hm-panel hm-panel-custom d-flex align-items-center gap-4 h-100">
              <div className="flex-grow-1">
                <p className="hm-eyebrow">Free customisation</p>
                <h2 className="hm-h2">Custom phone cases</h2>
                <p className="hm-sub">
                  Want a case that’s yours alone? Turn your favourite photo, artwork or idea into a custom cover for iPhone,
                  Samsung, OnePlus, Vivo, Oppo and more.
                </p>
                <ol className="hm-steps list-unstyled d-grid gap-2 fw-semibold my-4">
                  <li className="d-flex align-items-center gap-3">Pick your phone model</li>
                  <li className="d-flex align-items-center gap-3">Send us your photo, name or idea</li>
                  <li className="d-flex align-items-center gap-3">We print it, at no extra cost</li>
                </ol>
                <Button href={INSTAGRAM_DM} target="_blank" rel="noopener noreferrer" variant="ink" className="btn-offset d-inline-flex align-items-center gap-2">
                  <InstagramIcon width={18} height={18} /> DM us on Instagram
                </Button>
              </div>
              <Polaroid src={photoFor({ pick: 'custom-name-phone-case', match: 'custom' })} alt="Custom name phone case" caption="your name here" />
            </div>
          </Col>

          <Col lg={6} data-reveal="right" data-reveal-delay="120">
            <div className="hm-panel hm-panel-gift bg-pink text-white d-flex align-items-center gap-4 h-100">
              <div className="flex-grow-1">
                <p className="hm-eyebrow">Gift ideas</p>
                <h2 className="hm-h2">Phone case gift ideas</h2>
                <p className="hm-sub mb-4">
                  Need a gift under ₹500? Look through matching couple covers, cute designs and bold prints, from ₹{lowestPrice}.
                  A phone case gets used every day, so it’s a gift they’ll remember.
                </p>
                <Button as={Link} to="/shop" variant="sun" className="btn-offset">
                  Shop gift-ready covers <ArrowRight className="btn-arrow ms-1" size={18} strokeWidth={2.5} />
                </Button>
              </div>
              <Polaroid src={photoFor({ pick: 'spider-man-couple-photo-phone-case', match: 'couple' })} alt="Couple photo phone case" caption="for your person" />
            </div>
          </Col>
        </Row>
      </Container>
    </section>
  );
}
