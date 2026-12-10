import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

// Eyebrow + title + optional subtitle, with an optional action on the right (stacked on phones)
export default function SectionHead({ eyebrow, title, sub, action, center = false }) {
  const layout = center
    ? 'flex-column align-items-center text-center'
    : 'flex-column flex-sm-row align-items-start align-items-sm-end justify-content-between';

  return (
    <div className={`hm-head d-flex gap-3 ${layout}`} data-reveal>
      <div>
        {eyebrow && <p className="hm-eyebrow">{eyebrow}</p>}
        <h2 className="hm-h2">{title}</h2>
        {sub && <p className={`hm-sub${center ? ' mx-auto' : ''}`}>{sub}</p>}
      </div>
      {action}
    </div>
  );
}

// Underlined "View all →" style link for a section's action slot
export const SectionLink = ({ to, children }) => (
  <Link to={to} className="hm-link">{children} <ArrowRight size={16} strokeWidth={2.5} /></Link>
);
