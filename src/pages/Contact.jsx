import { useState } from 'react';
import { Container, Row, Col, Form, Button, Alert } from 'react-bootstrap';
import { Mail, MapPin, Send } from 'lucide-react';

const EMPTY_MESSAGE = { name: '', email: '', message: '' };

// Saves the message for the admin's Messages inbox
const useContactForm = () => {
  const [form, setForm] = useState(EMPTY_MESSAGE);
  const [status, setStatus] = useState({ sending: false, error: '', sent: false });

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setStatus({ sending: true, error: '', sent: false });
    try {
      const response = await fetch('/api/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'Could not send your message. Please try again.');
      setForm(EMPTY_MESSAGE);
      setStatus({ sending: false, error: '', sent: true });
    } catch (err) {
      setStatus({ sending: false, error: err.message, sent: false });
    }
  };

  return { form, set, submit, status };
};

const Contact = () => {
  const { form, set, submit, status } = useContactForm();
  return (
    <div style={{background: 'var(--clr-light)', backgroundImage: 'radial-gradient(var(--clr-dark) 0.5px, transparent 0.5px)', backgroundSize: '20px 20px', minHeight: '80vh'}}>
      <Container className="py-4 py-md-5 mb-4 mb-md-5">
        <div className="text-center mb-4 mb-md-5" data-reveal>
          <h1 className="page-title fw-bold" style={{textShadow: '3px 3px 0px var(--clr-primary)'}}>Contact Us</h1>
          <p className="page-subtitle fw-bold mt-3" style={{letterSpacing: '1px'}}>STREETWEAR MEETS CUSTOMER SERVICE</p>
        </div>

        <Row className="gx-lg-5 justify-content-center">
          <Col lg={4} className="mb-4 mb-lg-0" data-reveal="left" data-reveal-delay="120">
            <div className="bg-white border border-dark border-3 rounded p-3 p-md-4 h-100 brut-shadow" style={{'--sh': '8px'}}>
              <h2 className="fw-bold mb-3 mb-md-4 text-uppercase" style={{fontSize: 'clamp(1.15rem, 4.5vw, 1.5rem)'}}>Get In Touch</h2>
              <p className="fw-medium mb-4 mb-md-5">
                Have questions about an order or just want to say hi? Fill out the form and we'll get back to you as soon as possible.
              </p>
              
              <div className="mb-4 d-flex align-items-start gap-3">
                <div className="bg-primary-custom-light p-2 border border-dark border-2 rounded">
                  <MapPin size={24} />
                </div>
                <div>
                  <h6 className="fw-bold mb-1 text-uppercase">Address:</h6>
                  <p className="fw-medium text-secondary">Roop Nagar 1st, Pal Road, Jodhpur</p>
                </div>
              </div>
              
              <div className="d-flex align-items-start gap-3">
                <div className="bg-secondary p-2 border border-dark border-2 rounded text-white">
                  <Mail size={24} />
                </div>
                <div>
                  <h6 className="fw-bold mb-1 text-uppercase">Email:</h6>
                  <a href="mailto:info@covermania.in" className="fw-bold text-dark text-decoration-underline text-break">info@covermania.in</a>
                </div>
              </div>
            </div>
          </Col>
          
          <Col lg={7} data-reveal="right" data-reveal-delay="240">
            <div className="bg-white p-3 p-sm-4 p-md-5 border border-dark border-3 rounded brut-shadow" style={{'--sh': '10px', '--shc': 'var(--clr-primary)'}}>
              {status.sent && (
                <Alert variant="success" className="fw-bold">Thanks! Your message is on its way. We&apos;ll reply by email soon.</Alert>
              )}
              {status.error && <Alert variant="danger" className="fw-bold">{status.error}</Alert>}
              <Form onSubmit={submit}>
                <Form.Group className="mb-4" controlId="contact-name">
                  <Form.Label className="fw-bold text-uppercase" style={{fontSize: '0.85rem'}}>Name *</Form.Label>
                  <Form.Control type="text" placeholder="Your Name" className="customizer-select bg-light" style={{padding: '12px'}} required maxLength={100} value={form.name} onChange={set('name')} />
                </Form.Group>

                <Form.Group className="mb-4" controlId="contact-email">
                  <Form.Label className="fw-bold text-uppercase" style={{fontSize: '0.85rem'}}>Email *</Form.Label>
                  <Form.Control type="email" placeholder="your@email.com" className="customizer-select bg-light" style={{padding: '12px'}} required value={form.email} onChange={set('email')} />
                </Form.Group>

                <Form.Group className="mb-4" controlId="contact-message">
                  <Form.Label className="fw-bold text-uppercase" style={{fontSize: '0.85rem'}}>Message *</Form.Label>
                  <Form.Control as="textarea" rows={5} placeholder="How can we help you?" className="customizer-select bg-light" style={{padding: '12px'}} required maxLength={5000} value={form.message} onChange={set('message')} />
                </Form.Group>

                <Button type="submit" className="btn-primary-custom w-100 py-3 mt-2" disabled={status.sending}>
                   <Send size={20} className="me-2" /> {status.sending ? 'Sending…' : 'Send Message'}
                </Button>
              </Form>
            </div>
          </Col>
        </Row>
      </Container>
    </div>
  );
};

export default Contact;
