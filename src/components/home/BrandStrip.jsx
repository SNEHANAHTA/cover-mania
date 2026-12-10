import { Container } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { usePhones } from '../../hooks/useStoreOptions';
import { brandDisplayName, productLinkQuery } from '../../utils/shopFilters';

// Black strip of brand names, each opening the Shop for that brand
export default function BrandStrip() {
  const { brands } = usePhones();
  return (
    <section className="hm-brands bg-ink text-white" aria-label="Covers for all major brands">
      <Container className="d-flex flex-column flex-lg-row align-items-start align-items-lg-center gap-2 gap-lg-4">
        <p className="hm-brands-label d-inline-flex align-items-center gap-3 flex-shrink-0 fw-bold text-uppercase mb-0">
          Covers for all major brands
        </p>
        <ul className="hm-brand-list list-unstyled d-flex align-items-center justify-content-lg-between column-gap-4 w-100 min-w-0 mb-0">
          {brands.map((brand) => (
            <li key={brand}>
              <Link to={`/shop?${productLinkQuery({ brand })}`} className="fw-bolder text-uppercase">
                {brandDisplayName(brand)}
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
