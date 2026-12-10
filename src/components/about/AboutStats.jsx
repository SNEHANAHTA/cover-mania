import { Col, Container, Row } from 'react-bootstrap';

const STATS = [
  { value: '10K+', label: 'Happy Customers' },
  { value: '1K+', label: 'New Designs' },
  { value: 'Premium', label: 'Quality Guaranteed', highlight: true },
];

// Teal band with a zig-zag top edge
export default function AboutStats() {
  return (
    <div className="about-stats-band">
      <Container>
        <Row className="text-center gy-3" data-reveal-stagger>
          {STATS.map((stat) => (
            <Col md={4} key={stat.label}>
              <h2>{stat.value}</h2>
              <p className={stat.highlight ? 'text-pink' : undefined}>{stat.label}</p>
            </Col>
          ))}
        </Row>
      </Container>
    </div>
  );
}
