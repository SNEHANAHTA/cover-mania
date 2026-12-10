import { Container } from 'react-bootstrap';
import { AlertTriangle } from 'lucide-react';

// Warning about look-alike sellers using the CoverMania name
export default function AboutNotice() {
  return (
    <Container className="py-4 py-md-5">
      <div className="about-notice-box" data-reveal>
        <h3><AlertTriangle size={22} /> Important Notice</h3>
        <p className="text-white-50 mb-2">
          Many sellers may operate under similar names like <strong className="text-teal">CoverMania</strong>. We are <u>not affiliated</u> with any of them. We sell exclusively through our official website only.
        </p>
        <p className="fw-bold text-pink mb-0">
          We are not responsible for purchases made elsewhere.
        </p>
      </div>
    </Container>
  );
}
