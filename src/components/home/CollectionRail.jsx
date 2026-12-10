import { Container } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import useScrollEdges from '../../hooks/useScrollEdges';
import { useCategories, useCategoryLink, useStoreSettings } from '../../hooks/useStoreOptions';

import ProductImage from '../ProductImage';
// Tiles show a hand-picked product's photo; if it's ever removed, the first title containing `match`.
// A tile with a `category` opens that admin category in the Shop while it exists, otherwise `to`.
const COLLECTIONS = [
  { label: 'All Covers', to: '/shop', pick: 'spider-man-hoodie-phone-case-black-aesthetic-cover', match: 'spider', tint: 'var(--cm-paper)' },
  { label: 'Anime', category: 'anime', to: '/search?s=anime', pick: 'tanjiro-demon-slayer-anime-phone-case', match: 'anime', tint: 'var(--cm-teal-50)' },
  { label: 'Aesthetic', category: 'aesthetic', to: '/search?s=aesthetic', pick: 'aesthetic-cherry-phone-case', match: 'aesthetic', tint: 'var(--cm-pink-50)' },
  { label: 'Spider-Man', category: 'spider-man', to: '/search?s=spider', pick: 'spider-man-phone-case', match: 'spider', tint: 'var(--cm-sun-50)' },
  { label: 'Transparent', category: 'transparent', to: '/search?s=transparent', pick: 'starbucks-inspired-aesthetic-phone-case', match: 'transparent', tint: 'var(--cm-sky-50)' },
  { label: 'Cute', category: 'cute', to: '/search?s=cute', pick: 'cute-stitch-angel-cartoon-mobile-cover', match: 'cute', tint: 'var(--cm-lilac-50)' },
  { label: 'Glass Covers', to: '/shop?type=glass', pick: 'navy-blue-floral-glass-phone-case', match: 'glass', tint: 'var(--cm-teal-50)' },
];

const TINTS = ['var(--cm-teal-50)', 'var(--cm-pink-50)', 'var(--cm-sun-50)', 'var(--cm-sky-50)', 'var(--cm-lilac-50)'];

// The pills: the admin's choice of categories (Settings > Home page) after "All Covers", or the built-in set
const useCollections = () => {
  const { homeCategoryIds } = useStoreSettings();
  const categories = useCategories();
  const chosen = homeCategoryIds
    .map((id) => categories.find((c) => c.id === id))
    .filter(Boolean);
  if (!chosen.length) return COLLECTIONS;
  return [
    COLLECTIONS[0],
    ...chosen.map((c, i) => ({ label: c.name, category: c.slug, categoryId: c.id, to: '/shop', tint: TINTS[i % TINTS.length] })),
  ];
};

// Collection pills in a bordered rail, half over the hero and half over the brand strip.
// The frame stays put; the row inside scrolls when it doesn't fit, fading only the side(s)
// that have more pills to show.
export default function CollectionRail({ photoFor }) {
  const [scrollRef, { atStart, atEnd }] = useScrollEdges();
  const linkFor = useCategoryLink();
  const collections = useCollections();
  const fade = `${atStart ? '' : ' fade-start'}${atEnd ? '' : ' fade-end'}`;

  return (
    <Container className="hm-cats-wrap">
      <nav className="hm-cats" aria-label="Shop by collection" data-reveal="fade" data-reveal-delay="300">
        <div ref={scrollRef} className={`hm-cats-scroll d-flex gap-2${fade}`}>
          {collections.map((c) => {
            const src = photoFor(c);
            return (
              <Link key={c.label} to={linkFor(c.category, c.to)} className="hm-cat d-inline-flex align-items-center bg-white fw-semibold">
                <span className="hm-cat-thumb rounded-circle" style={{ '--tint': c.tint }}>
                  {src && <ProductImage src={src} size="thumb" loading="lazy" />}
                </span>
                {c.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </Container>
  );
}
