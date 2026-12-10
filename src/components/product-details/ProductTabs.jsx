import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { Check, ArrowRight, Star } from 'lucide-react';
import useProductReviews from '../../hooks/useProductReviews';
import { coverTypes } from '../../utils/mockData';
import { usePhones } from '../../hooks/useStoreOptions';
import { InstagramIcon } from './PdpIcons';

// Yellow "sticker" highlight for key phrases
const HL = ({ children }) => <strong className="pdp-hl">{children}</strong>;

const EXPLORE_LINKS = [
  { label: 'All Phone Cases', to: '/shop' },
  { label: 'Glass Covers', to: '/shop' },
  { label: 'Soft Covers', to: '/shop' },
  { label: 'Hard Covers', to: '/shop' },
  { label: 'Spider-Man Collection', to: '/search?s=spider-man' },
];

const WHY_CUSTOM = [
  'Free customization (no extra charges)',
  'Works for all phone models',
  'High-quality printing and finish',
  'Unique designs made just for you',
];

// Fallback copy for products that don't carry their own description fields yet.
// Per-product overrides: product.descriptionHtml (cleaned HTML from the WordPress import),
// or product.description / product.descriptionOutro (string[] paragraphs);
// product.specs ({ label, value }[]).
const defaultIntro = (title) => [
  `The ${title} gives your phone a look that feels personal. The artwork is printed edge to edge, so the design stays sharp and vivid from every angle.`,
  'It is easy to pair with everyday outfits and accessories, and the clean finish keeps it looking good whether you are at college, at work or out with friends.',
];

const defaultSpecs = (title) => [
  { label: 'Design', value: title },
  { label: 'Finish', value: 'Matte / Gloss' },
  { label: 'Protection', value: 'Scratch + minor drop protection' },
  { label: 'Print', value: 'High-quality, fade-resistant print' },
  { label: 'Fit', value: 'Made for your exact brand and model' },
];

const defaultOutro = () => [
  'Before ordering, choose the exact phone model from the options above. Different versions of a phone can have different dimensions and camera placements, so check the model name carefully. Material, finish and protection depend on the cover type you select.',
];

const DescriptionPanel = ({ product }) => {
  const navigate = useNavigate();
  const html = product.descriptionHtml;
  const intro = product.description?.length ? product.description : defaultIntro(product.title);
  const outro = product.descriptionOutro?.length ? product.descriptionOutro : defaultOutro(product.title);
  // Imported descriptions only get a spec card when the store listed specs for that design
  const specs = product.specs?.length ? product.specs : html ? [] : defaultSpecs(product.title);

  // Links inside the imported HTML are plain <a> tags; open the in-app ones without a page reload
  const openInternalLink = (e) => {
    const href = e.target.closest('a')?.getAttribute('href');
    if (!href?.startsWith('/') || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    navigate(href);
  };

  return (
    <>
      <div className={`pdp-desc-grid${specs.length ? '' : ' is-single'}`}>
        {html ? (
          <div className="pdp-copy pdp-rich" onClick={openInternalLink} dangerouslySetInnerHTML={{ __html: html }} />
        ) : (
          <div className="pdp-copy">
            {[...intro, ...outro].map((text, i) => <p key={i}>{text}</p>)}
          </div>
        )}

        {specs.length > 0 && (
          <div className="pdp-spec-card">
            <h3>Design specifications</h3>
            <dl>
              {specs.map(({ label, value }) => (
                <div className="pdp-spec-row" key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}
      </div>

      <div className="pdp-block">
        <h3 className="pdp-block-title">Explore more styles</h3>
        <div className="pdp-chips">
          {EXPLORE_LINKS.map(({ label, to }) => (
            <Link key={label} to={to} className="pdp-chip">
              {label} <ArrowRight size={14} strokeWidth={2.75} />
            </Link>
          ))}
        </div>
      </div>

      <div className="pdp-block">
        <div className="pdp-feature-grid">
          <div className="pdp-feature is-teal">
            <h3><span aria-hidden="true">🎨</span> Free Custom Phone Case Design</h3>
            <p>
              At CoverMania, we offer <HL>free mobile case customization</HL> to help you create a design that truly
              matches your style. Add your name, favourite graphics or a unique idea and we’ll customize your case{' '}
              <HL>at no extra cost</HL>.
            </p>
            <a href="https://ig.me/m/covermania.in" target="_blank" rel="noopener noreferrer" className="pdp-insta-btn">
              <InstagramIcon /> DM us @covermania.in
            </a>
          </div>

          <div className="pdp-feature is-yellow">
            <h3><span aria-hidden="true">💡</span> Why Choose Our Custom Cases?</h3>
            <ul className="pdp-checks">
              {WHY_CUSTOM.map((item) => (
                <li key={item}>
                  <span className="pdp-check-icon"><Check size={13} strokeWidth={3.5} /></span>
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="pdp-callout">
          <p>
            🛒 Choose your phone model and get this design today. <strong>More designs coming soon — all available for
            every device.</strong>
          </p>
        </div>
        <p className="pdp-note">
          <strong>Note:</strong> Images are for illustration purposes. The design placement will be customized according
          to your selected device model and cover type for accurate fitting.
        </p>
      </div>
    </>
  );
};

const AdditionalInfoPanel = () => {
  const { brands } = usePhones();
  return (
    <table className="pdp-attr">
      <tbody>
        <tr>
          <th scope="row">Cover Type</th>
          <td>{coverTypes.join(', ')}</td>
        </tr>
        <tr>
          <th scope="row">Available For</th>
          <td>{brands.join(', ')}</td>
        </tr>
      </tbody>
    </table>
  );
};

const Stars = ({ rating, size = 15 }) => (
  <span className="pdp-stars" role="img" aria-label={`${rating} out of 5 stars`}>
    {[1, 2, 3, 4, 5].map((n) => (
      <Star key={n} size={size} strokeWidth={2} fill={n <= Math.round(rating) ? 'currentColor' : 'none'} aria-hidden="true" />
    ))}
  </span>
);

const formatReviewDate = (date) =>
  new Date(date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

const EMPTY_REVIEW = { rating: 0, body: '', name: '', email: '' };

const ReviewsPanel = ({ product, reviews }) => {
  const user = useSelector((state) => state.auth.user);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(() => ({ ...EMPTY_REVIEW, name: user?.name || '', email: user?.email || '' }));
  const [status, setStatus] = useState({ sending: false, error: '', sent: false });

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.rating) {
      setStatus({ sending: false, error: 'Please pick a star rating.', sent: false });
      return;
    }
    setStatus({ sending: true, error: '', sent: false });
    const error = await reviews.submit(form);
    setStatus({ sending: false, error, sent: !error });
    if (!error) {
      setShowForm(false);
      setForm((f) => ({ ...f, rating: 0, body: '' }));
    }
  };

  return (
    <>
      <div className="pdp-reviews-empty">
        <div>
          {reviews.count > 0 ? (
            <>
              <h3 className="d-flex align-items-center gap-2">
                <Stars rating={reviews.average} size={18} /> {reviews.average.toFixed(1)} out of 5
              </h3>
              <p>Based on {reviews.count} {reviews.count === 1 ? 'review' : 'reviews'}</p>
            </>
          ) : (
            <>
              <h3>No reviews yet</h3>
              <p>Be the first to share your thoughts on this case.</p>
            </>
          )}
        </div>
        {!showForm && (
          <button type="button" className="pdp-review-btn" onClick={() => { setShowForm(true); setStatus((s) => ({ ...s, sent: false })); }}>
            Write a review
          </button>
        )}
      </div>

      {status.sent && (
        <p className="pdp-review-note" role="status">Thanks! Your review will appear here once we&apos;ve checked it.</p>
      )}

      {showForm && (
        <form className="pdp-review-form" onSubmit={handleSubmit} aria-label={`Review ${product.title}`}>
          <fieldset className="is-wide pdp-star-picker">
            <legend>Your rating *</legend>
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                className={n <= form.rating ? 'is-on' : ''}
                aria-label={`${n} star${n === 1 ? '' : 's'}`}
                aria-pressed={form.rating === n}
                onClick={() => setForm((f) => ({ ...f, rating: n }))}
              >
                <Star size={24} strokeWidth={2} fill={n <= form.rating ? 'currentColor' : 'none'} aria-hidden="true" />
              </button>
            ))}
          </fieldset>
          <div className="is-wide">
            <label htmlFor="pdp-review-text">Your review *</label>
            <textarea id="pdp-review-text" rows={4} required maxLength={3000} value={form.body} onChange={set('body')} />
          </div>
          <div>
            <label htmlFor="pdp-review-name">Name *</label>
            <input id="pdp-review-name" type="text" required maxLength={100} value={form.name} onChange={set('name')} />
          </div>
          <div>
            <label htmlFor="pdp-review-email">Email *</label>
            <input id="pdp-review-email" type="email" required value={form.email} onChange={set('email')} />
          </div>
          {status.error && <p className="is-wide pdp-error mb-0" role="alert">{status.error}</p>}
          <button type="submit" className="pdp-review-submit" disabled={status.sending}>
            {status.sending ? 'Sending…' : 'Submit review'}
          </button>
        </form>
      )}

      {reviews.reviews.length > 0 && (
        <ul className="pdp-review-list">
          {reviews.reviews.map((review) => (
            <li key={review.id} className="pdp-review">
              <div className="pdp-review-head">
                <Stars rating={review.rating} />
                <strong>{review.name}</strong>
                <span>{formatReviewDate(review.createdAt)}</span>
              </div>
              <p>{review.body}</p>
            </li>
          ))}
        </ul>
      )}
    </>
  );
};

// short labels are used on phones so all three tabs fit in one row
const tabs = (reviewCount) => [
  { key: 'description', label: 'Description', short: 'Description' },
  { key: 'additional', label: 'Additional information', short: 'Additional info' },
  { key: 'reviews', label: `Reviews (${reviewCount})`, short: `Reviews (${reviewCount})` },
];

const ProductTabs = ({ product }) => {
  const [tab, setTab] = useState('description');
  const reviews = useProductReviews(product.id);

  return (
    <section className="pdp-section">
      <div className="pdp-container">
        <div className="pdp-tabs-nav" role="tablist" aria-label="Product information">
          {tabs(reviews.count).map(({ key, label, short }) => (
            <button
              key={key}
              type="button"
              role="tab"
              id={`pdp-tab-${key}`}
              aria-selected={tab === key}
              aria-controls="pdp-tab-panel"
              className={`pdp-tab-btn${tab === key ? ' is-active' : ''}`}
              aria-label={label}
              onClick={() => setTab(key)}
            >
              <span className="pdp-tab-full">{label}</span>
              <span className="pdp-tab-short">{short}</span>
            </button>
          ))}
        </div>

        <div className="pdp-panel" role="tabpanel" id="pdp-tab-panel" aria-labelledby={`pdp-tab-${tab}`}>
          {tab === 'description' && <DescriptionPanel product={product} />}
          {tab === 'additional' && <AdditionalInfoPanel />}
          {tab === 'reviews' && <ReviewsPanel product={product} reviews={reviews} />}
        </div>
      </div>
    </section>
  );
};

export default ProductTabs;
