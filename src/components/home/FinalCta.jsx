import { Button, Container } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { useStoreSettings } from '../../hooks/useStoreOptions';

// Closing call to action: a dark rounded panel above the footer
export default function FinalCta() {
  const { lowestPrice } = useStoreSettings();
  return (
    <section className="hm-section pt-0">
      <Container>
        <div className="hm-cta on-dark text-center text-white" data-reveal="zoom">
          <h2 className="hm-cta-title mb-3">Find your <span className="text-teal">next cover</span></h2>
          <p className="hm-cta-text mx-auto mb-4 pb-2">
            Cute, aesthetic or designer, there’s a cover here for your phone. Starting at ₹{lowestPrice}.
          </p>
          <div className="d-grid d-sm-flex justify-content-sm-center gap-3">
            <Button as={Link} to="/shop" variant="pink" className="btn-offset">Shop all mobile covers</Button>
            <Button href="#new-designs" variant="sun" className="btn-offset">Shop new designs</Button>
          </div>
        </div>
      </Container>
    </section>
  );
}
