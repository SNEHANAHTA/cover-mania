import { Button, Col, Row } from 'react-bootstrap';

// Grid of placeholder cards shaped like ProductCard, shown while the catalogue loads
export function ShopSkeletonGrid({ count = 8 }) {
  return (
    <Row xs={2} md={3} xxl={4} className="gx-2 gy-4 gx-md-3" aria-busy="true" aria-label="Loading designs">
      {Array.from({ length: count }, (_, i) => (
        <Col key={i}>
          <div className="pc shop-skeleton" aria-hidden="true">
            <div className="pc-media shop-shimmer" />
            <div className="pt-3 px-1">
              <div className="shop-shimmer shop-skeleton-line" />
              <div className="shop-shimmer shop-skeleton-line w-50" />
            </div>
          </div>
        </Col>
      ))}
    </Row>
  );
}

// Empty / error message with an optional action button
export function ShopMessage({ icon, title, text, actionLabel, onAction, role }) {
  return (
    <div className="shop-message text-center mx-auto my-4 px-4 py-5" role={role}>
      <div className="shop-message-icon d-inline-grid rounded-circle mb-3">{icon}</div>
      <h2 className="fs-5 fw-bold mb-2">{title}</h2>
      <p className="text-body-secondary mb-4">{text}</p>
      {actionLabel && <Button variant="ink" className="px-4 fw-semibold" onClick={onAction}>{actionLabel}</Button>}
    </div>
  );
}
