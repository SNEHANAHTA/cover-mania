import { Accordion, Button, Col, Container, Row } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { brandDisplayName } from '../../utils/shopFilters';
import { usePhones, useStoreSettings } from '../../hooks/useStoreOptions';
import { INSTAGRAM_DM, INSTAGRAM_HANDLE, SUPPORT_EMAIL } from '../../utils/storeInfo';

// Answers are kept true to this store: see the Shipping and Refund policy pages.
// The first one comes from the admin's phone list, prices and shipping from the admin's Settings.
const phonesFaq = ({ brands, count }) => ({
  q: 'Which phones do you make covers for?',
  a: <>Every design is printed to order for {count} models across {brands.length} brands: {brands.map(brandDisplayName).join(', ')}. Pick your phone on the product page and we print the design to fit it.</>,
});

const coversFaq = (prices) => ({
  q: 'Which is better: a soft, hard or glass cover?',
  a: <>Soft covers are flexible and grippy. Hard covers give the sharpest print and a slimmer feel. Glass covers have a glossy, premium finish. Soft covers cost ₹{prices['Soft Cover']}, hard covers ₹{prices['Hard Cover']} and glass covers ₹{prices['Glass Cover']}.</>,
});

const deliveryFaq = (freeShippingOver) => ({
  q: 'How long does delivery take?',
  a: <>Orders are processed within 1–2 business days, and standard shipping takes 3–7 business days. Shipping is free on orders over ₹{freeShippingOver}. More in our <Link to="/shipping">Shipping Policy</Link>.</>,
});

const CUSTOM_FAQ = 
{
  q: 'Can I get a custom design?',
  a: <>Yes, and customisation is free. Send us your photo, name or idea on <a href={INSTAGRAM_DM} target="_blank" rel="noopener noreferrer">Instagram {INSTAGRAM_HANDLE}</a> and we’ll print it on the cover for your phone.</>,
};

const RETURNS_FAQ = {
  q: 'What is your return policy?',
  a: <>You can return unused covers in their original packaging within 7 days of delivery. Customised covers can only be returned for a printing or manufacturing defect. See the full <Link to="/refund">Refund &amp; Return Policy</Link>.</>,
};

export default function HomeFaq() {
  const phones = usePhones();
  const { coverPrices, freeShippingOver } = useStoreSettings();
  const faqs = [phonesFaq(phones), coversFaq(coverPrices), CUSTOM_FAQ, deliveryFaq(freeShippingOver), RETURNS_FAQ];
  return (
    <section className="hm-section">
      <Container>
        <Row className="gy-4 gx-lg-5 align-items-start">
          <Col lg={5}>
            <div className="hm-faq-side" data-reveal>
              <p className="hm-eyebrow">FAQs</p>
              <h2 className="hm-h2">Mobile cover &amp; phone case FAQs</h2>
              <p className="hm-sub mb-4">Can’t find what you’re looking for? Write to us and we’ll get back to you.</p>
              <Button href={`mailto:${SUPPORT_EMAIL}`} variant="ink-outline" className="btn-offset">Email {SUPPORT_EMAIL}</Button>
            </div>
          </Col>
          <Col lg={7}>
            <Accordion defaultActiveKey="0" className="hm-faq d-grid gap-3" data-reveal-stagger data-reveal-delay="100">
              {faqs.map((faq, i) => (
                <Accordion.Item eventKey={String(i)} key={faq.q}>
                  <Accordion.Header as="h3">{faq.q}</Accordion.Header>
                  <Accordion.Body>{faq.a}</Accordion.Body>
                </Accordion.Item>
              ))}
            </Accordion>
          </Col>
        </Row>
      </Container>
    </section>
  );
}
