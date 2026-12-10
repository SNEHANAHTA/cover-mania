import { Breadcrumb, Container } from 'react-bootstrap';
import { Link } from 'react-router-dom';

const LINK_PROPS = { className: 'text-dark text-decoration-none' };

// Earlier steps link back; the current one is the highlighted last crumb
const TRAILS = {
  address: { links: [['Home', '/'], ['Cart', '/cart']], current: 'Shipping Address' },
  payment: { links: [['Home', '/'], ['Cart', '/cart'], ['Address', '/checkout']], current: 'Payment' },
};

// Page frame shared by the checkout steps: background, breadcrumb and heading.
// step: 'address' | 'payment'. Needs ../../pages/Checkout.css (imported by the pages).
export default function CheckoutLayout({ step, title, children }) {
  const { links, current } = TRAILS[step];

  return (
    <div className="checkout-page">
      <Container className="py-4 py-md-5">
        <Breadcrumb className="checkout-crumbs mb-3 mb-md-4" listProps={{ className: 'small fw-bold text-uppercase' }}>
          {links.map(([label, to]) => (
            <Breadcrumb.Item key={to} linkAs={Link} linkProps={{ to, ...LINK_PROPS }}>{label}</Breadcrumb.Item>
          ))}
          <Breadcrumb.Item active>{current}</Breadcrumb.Item>
        </Breadcrumb>

        <h1 className="section-title fw-bold mb-4 mb-md-5">{title}</h1>

        {children}
      </Container>
    </div>
  );
}
