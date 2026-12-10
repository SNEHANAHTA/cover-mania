import { Col, Container, Row } from 'react-bootstrap';

const INSTAGRAM_URL = 'https://www.instagram.com/covermania.in';

// tone: top border and title colour (.is-sun / .is-pink in About.css)
function StatementCard({ title, tone, children }) {
  return (
    <div className={`about-mv-card is-${tone}`}>
      <h4>{title}</h4>
      {children}
    </div>
  );
}

export default function AboutMissionVision() {
  return (
    <Container className="pb-5">
      <Row className="gy-4" data-reveal-stagger>
        <Col md={6}>
          <StatementCard title="Our Mission" tone="sun">
            <p className="text-white-50 mb-0">
              To supply the culture with a seamless blend of affordable, highly protective, and unapologetically stylish phone covers, proving that elite design and durability don't have to break the bank.
            </p>
          </StatementCard>
        </Col>
        <Col md={6}>
          <StatementCard title="Our Vision" tone="pink">
            <p className="text-white-50 mb-2">
              To elevate the everyday phone case from a boring utility item into a defining fashion statement, creating an extension of your personal streetwear style and identity.
            </p>
            <p className="text-white-50 mb-0">
              Join the movement on{' '}
              <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className="text-teal">
                @Instagram
              </a>.
            </p>
          </StatementCard>
        </Col>
      </Row>
    </Container>
  );
}
