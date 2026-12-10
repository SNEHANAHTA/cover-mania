import { Col, Container, Row, Spinner } from 'react-bootstrap';
import ProductCard from '../ProductCard';
import ProductSlider from '../ProductSlider';
import SectionHead, { SectionLink } from './SectionHead';

// Dark band with the store's featured (top drop) designs in a slider
export function FeaturedPicks({ products }) {
  if (!products.length) return null;
  return (
    <section className="hm-section bg-ink on-dark">
      <Container>
        <SectionHead
          eyebrow="Handpicked"
          title="Featured picks"
          sub="Handpicked fresh drops, just for you."
          action={<SectionLink to="/shop">View all</SectionLink>}
        />
        <ProductSlider products={products} />
      </Container>
    </section>
  );
}

// The newest designs as a 2-up (phones) / 4-up grid
export function NewDesigns({ products, loading }) {
  return (
    <section className="hm-section" id="new-designs">
      <Container>
        <SectionHead
          eyebrow="Just dropped"
          title="New phone case designs"
          sub="We add fresh prints regularly, from sunflower fields and lavender butterflies to retro “Welcome to My World” art. See each one up close before you decide."
          action={<SectionLink to="/shop">Shop all</SectionLink>}
        />
        {products.length > 0 ? (
          <Row xs={2} md={4} className="gx-2 gy-4 gx-md-3" data-reveal-stagger data-reveal-delay="80">
            {products.map((product) => (
              <Col key={product.id}><ProductCard product={product} /></Col>
            ))}
          </Row>
        ) : (
          loading && (
            <div className="d-flex justify-content-center py-5">
              <Spinner animation="border" role="status"><span className="visually-hidden">Loading designs…</span></Spinner>
            </div>
          )
        )}
      </Container>
    </section>
  );
}
