const PHRASES = ['Mobile Covers', 'Protect Your Vibe', 'Cute & Aesthetic Cases', 'Exact Fit', 'Free Customisation'];
const LINE = [...PHRASES, ...PHRASES];

// Tilted black band of scrolling phrases (decorative). Two identical tracks loop seamlessly.
export default function Marquee() {
  return (
    <div className="hm-marquee-wrap" aria-hidden="true">
      <div className="hm-marquee d-flex bg-ink text-white">
        {[0, 1].map((copy) => (
          <div className="hm-marquee-track d-flex" key={copy}>
            {LINE.map((text, i) => (
              <span key={i} className="fw-bolder text-uppercase">{text}<i>///</i></span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
