import { Button, Container } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import SectionHead from './SectionHead';
import { productLinkQuery } from '../../utils/shopFilters';
import { usePhones } from '../../hooks/useStoreOptions';

// Popular models; each chip opens the Shop with that phone selected. Models the admin has removed are skipped.
const POPULAR_MODELS = [
  { brand: 'Apple', model: 'iPhone 16', label: 'iPhone 16 Back Cover' },
  { brand: 'Apple', model: 'iPhone 15 Pro Max', label: 'iPhone 15 Pro Max Cover' },
  { brand: 'Apple', model: 'iPhone 15', label: 'iPhone 15 Case' },
  { brand: 'Apple', model: 'iPhone 14', label: 'iPhone 14 Back Cover' },
  { brand: 'Samsung', model: 'Galaxy S24 Ultra', label: 'Galaxy S24 Ultra Cover' },
  { brand: 'Samsung', model: 'Galaxy S23', label: 'Galaxy S23 Case' },
  { brand: 'OnePlus', model: 'OnePlus 12', label: 'OnePlus 12 Cover' },
  { brand: 'Google', model: 'Pixel 8 Pro', label: 'Pixel 8 Pro Back Cover' },
  { brand: 'Vivo', model: 'Vivo V29', label: 'Vivo V29 Cover' },
  { brand: 'Xiaomi', model: 'Redmi Note 12', label: 'Redmi Note 12 Cover' },
  { brand: 'Realme', model: 'Realme 12 Pro', label: 'Realme 12 Pro Case' },
  { brand: 'Motorola', model: 'Edge 50 Pro', label: 'Motorola Edge 50 Pro Cover' },
];
const TINTS = ['#fff', 'var(--cm-sky-50)', 'var(--cm-pink-50)'];

export default function ModelChips() {
  const phones = usePhones();
  const popular = POPULAR_MODELS.filter((m) => phones.byBrand[m.brand]?.some((model) => model.name === m.model));
  return (
    <section className="hm-section">
      <Container>
        <SectionHead
          center
          eyebrow="Exact fit"
          title="Covers for your phone model"
          sub="Choose your brand, then your model. Every cover is made for a precise fit."
        />
        <ul className="hm-models list-unstyled d-flex flex-wrap justify-content-center gap-2 gap-sm-3 mx-auto mb-0" data-reveal-stagger data-reveal-delay="80">
          {popular.map((m, i) => (
            <li key={m.model}>
              <Button
                as={Link}
                to={`/shop?${productLinkQuery({ brand: m.brand, model: m.model })}`}
                variant="tint"
                className="hm-model"
                style={{ '--tint': TINTS[i % TINTS.length] }}
              >
                {m.label}
              </Button>
            </li>
          ))}
          <li>
            <Button as={Link} to="/shop" variant="ink" className="hm-model d-inline-flex align-items-center gap-2">
              All {phones.count} models <ArrowRight size={15} strokeWidth={2.5} />
            </Button>
          </li>
        </ul>
      </Container>
    </section>
  );
}
