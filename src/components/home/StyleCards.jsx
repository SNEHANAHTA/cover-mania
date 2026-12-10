import { Col, Container, Row } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import SectionHead, { SectionLink } from './SectionHead';
import { useCategoryLink } from '../../hooks/useStoreOptions';

import ProductImage from '../ProductImage';
const STYLES = [
  {
    title: 'Aesthetic Covers', category: 'aesthetic', to: '/search?s=aesthetic', pick: 'boho-floral-phone-case', match: 'aesthetic', tint: 'var(--cm-sun-50)',
    text: 'Soft retro collages, abstract waves and hand-drawn art for a calm, put-together look.',
  },
  {
    title: 'Cute Cases', category: 'cute', to: '/search?s=cute', pick: 'blue-daisy-floral-phone-case', match: 'cute', tint: 'var(--cm-sky-50)',
    text: 'Kawaii characters, florals and pastel prints that brighten up your everyday carry.',
  },
  {
    title: 'Designer Cases', category: 'designer', to: '/search?s=designer', pick: 'custom-polaroid-sticker-phone-case', match: 'designer', tint: 'var(--cm-pink-50)',
    text: 'Bold graphics and limited-run drops for anyone who would rather not blend in.',
  },
  {
    title: 'Transparent', category: 'transparent', to: '/search?s=transparent', pick: 'aesthetic-collage-transparent-phone-case', match: 'transparent', tint: 'var(--cm-lilac-50)',
    text: 'Clear cases that show off your phone’s own colour, with a print that still stands out.',
  },
  {
    title: 'Hard & Glass', to: '/shop?type=glass', pick: 'spider-man-collage-design-mobile-cover', match: 'glass', tint: 'var(--cm-teal-50)',
    text: 'Sharp prints with a glossy finish for a sleeker, more premium feel.',
  },
];

// Five style cards: one row on wide screens, a sideways-scrolling row below that.
// A card with a `category` opens that admin category in the Shop while it exists, otherwise `to`.
export default function StyleCards({ photoFor }) {
  const linkFor = useCategoryLink();
  return (
    <section className="hm-section bg-paper" id="styles">
      <Container>
        <SectionHead eyebrow="Collections" title="Shop phone cases by style" action={<SectionLink to="/shop">View all covers</SectionLink>} />
        <Row className="hm-styles flex-nowrap flex-xl-wrap g-3" data-reveal-stagger data-reveal-delay="80">
          {STYLES.map((s) => {
            const src = photoFor(s);
            return (
              <Col key={s.title} xs={9} sm={5} md={4} xl>
                <Link to={linkFor(s.category, s.to)} className="hm-style d-flex flex-column h-100">
                  <div className="hm-style-media" style={{ '--tint': s.tint }}>
                    {src && <ProductImage src={src} size="card" loading="lazy" />}
                  </div>
                  <div className="d-flex flex-column flex-grow-1 p-3">
                    <h3 className="hm-style-title mb-2">{s.title}</h3>
                    <p className="hm-style-text mb-3">{s.text}</p>
                    <span className="hm-style-cta d-inline-flex align-items-center gap-1 mt-auto fw-bold">
                      Shop now <ArrowUpRight size={16} strokeWidth={2.5} />
                    </span>
                  </div>
                </Link>
              </Col>
            );
          })}
        </Row>
      </Container>
    </section>
  );
}
