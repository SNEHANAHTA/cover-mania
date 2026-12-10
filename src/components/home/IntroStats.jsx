import { Col, Container, Row } from 'react-bootstrap';
import { usePhones, useStoreSettings } from '../../hooks/useStoreOptions';

// Short "about the store" copy and a row of four numbers
export default function IntroStats({ designCount }) {
  const phones = usePhones();
  const { lowestPrice } = useStoreSettings();
  const stats = [
    { value: designCount, label: 'Unique designs', tint: 'var(--cm-teal-50)' },
    { value: phones.brands.length, label: 'Phone brands', tint: 'var(--cm-pink-50)' },
    { value: `${phones.count}+`, label: 'Phone models', tint: 'var(--cm-sun-50)' },
    { value: 3, label: 'Finishes: soft, hard & glass', tint: 'var(--cm-lilac-50)' },
  ];

  return (
    <section className="hm-section">
      <Container>
        <Row className="gy-4 gx-lg-5">
          <Col lg={6} data-reveal>
            <p className="hm-eyebrow">Welcome to CoverMania</p>
            <h2 className="hm-h2">Mobile covers that match your style</h2>
          </Col>
          <Col lg={6} className="hm-intro-copy" data-reveal data-reveal-delay="120">
            <p>
              CoverMania is an online store for <strong className="text-ink">printed mobile covers and phone cases</strong>.
              Browse aesthetic, cute, designer and transparent styles in soft, hard and glass finishes.
            </p>
            <p>
              Each cover is cut for your exact phone model, so the camera, buttons and charging port line up properly.
              Every product page has close-up photos, so you can see the print before you order. Prices start at ₹{lowestPrice}.
            </p>
          </Col>
        </Row>

        <Row as="ul" xs={2} md={4} className="hm-stats list-unstyled g-0 mt-5 mb-0" data-reveal data-reveal-delay="200">
          {stats.map((s) => (
            <Col as="li" key={s.label} className="hm-stat" style={{ '--tint': s.tint }}>
              <strong className="hm-stat-value d-block fw-bolder">{s.value}</strong>
              <span className="hm-stat-label d-block">{s.label}</span>
            </Col>
          ))}
        </Row>
      </Container>
    </section>
  );
}
