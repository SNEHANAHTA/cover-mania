import { useLayoutEffect, useRef } from 'react';

// Scroll-reveal for the whole storefront (styles: "SCROLL REVEAL" in index.css).
//
//   data-reveal                 element animates in the first time it scrolls into view
//   data-reveal="left|right|zoom|fade"   other entrance styles (default rises up)
//   data-reveal-delay="200"     wait 200ms first
//   data-reveal-stagger         on a parent: each direct child reveals on its own, and children
//                               that come into view together cascade one after another
//
// On the first visit to a page everything animates; when you come back to a page you've
// already seen in this visit, it shows straight away. Reloading counts as a new visit.

const SELECTOR = '[data-reveal], [data-reveal-stagger] > *';

// Pages that never animate (no page fade, and shared parts like the footer appear instantly there)
export const isStaticPage = (pathname) => pathname.startsWith('/product/');
const MAX_STEPS = 7;
const seenPages = new Set();

const motionAllowed = () =>
  typeof window !== 'undefined'
  && 'IntersectionObserver' in window
  && 'MutationObserver' in window
  && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const delayOf = (el) => `${parseInt(el?.getAttribute('data-reveal-delay'), 10) || 0}ms`;

// Top-to-bottom, then left-to-right (rows of cards can be a few px out of line)
const readingOrder = (a, b) => {
  const ra = a.boundingClientRect;
  const rb = b.boundingClientRect;
  return Math.round((ra.top - rb.top) / 24) || ra.left - rb.left;
};

export default function useScrollReveal(pathname) {
  const instantRef = useRef(false);
  const prevPathRef = useRef(null);

  // Layout effects run during the commit, before the MutationObserver below sees the new page.
  // Declared first so it runs before the setup effect on mount.
  useLayoutEffect(() => {
    if (prevPathRef.current !== null && prevPathRef.current !== pathname) {
      seenPages.add(prevPathRef.current);
    }
    prevPathRef.current = pathname;
    instantRef.current = seenPages.has(pathname) || isStaticPage(pathname);
  }, [pathname]);

  useLayoutEffect(() => {
    if (!motionAllowed()) return undefined;

    const io = new IntersectionObserver((entries) => {
      const stepsPerParent = new Map();
      entries
        .filter((entry) => entry.isIntersecting)
        .sort(readingOrder)
        .forEach(({ target }) => {
          io.unobserve(target);
          if (instantRef.current) {
            target.setAttribute('data-revealed', 'instant');
            return;
          }
          if (target.hasAttribute('data-reveal-child')) {
            const parent = target.parentElement;
            const step = stepsPerParent.get(parent) || 0;
            stepsPerParent.set(parent, step + 1);
            target.style.setProperty('--reveal-delay', delayOf(parent));
            target.style.setProperty('--reveal-i', String(Math.min(step, MAX_STEPS)));
          }
          target.setAttribute('data-revealed', 'true');
        });
    // threshold 0 + a bottom margin: fires once the element's top is ~8% above the fold,
    // and still works for elements taller than the screen
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0 });

    const track = (el) => {
      if (el.hasAttribute('data-revealed')) return;
      const isChild = !el.hasAttribute('data-reveal') && el.parentElement?.hasAttribute('data-reveal-stagger');
      if (isChild) el.setAttribute('data-reveal-child', '');
      if (instantRef.current) {
        el.setAttribute('data-revealed', 'instant');
        return;
      }
      if (!isChild) {
        // Set both, so a nested element never inherits a parent's timing
        el.style.setProperty('--reveal-delay', delayOf(el));
        el.style.setProperty('--reveal-i', '0');
      }
      io.observe(el);
    };

    const scan = (node) => {
      if (node.nodeType !== Node.ELEMENT_NODE) return;
      if (node.matches(SELECTOR)) track(node);
      node.querySelectorAll(SELECTOR).forEach(track);
    };

    // Picks up every page, product card, etc. React renders later on
    const mo = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => mutation.addedNodes.forEach(scan));
    });

    // Added before the first paint, so marked elements never flash in and then disappear
    document.documentElement.classList.add('reveal-on');
    scan(document.body);
    mo.observe(document.body, { childList: true, subtree: true });

    return () => {
      mo.disconnect();
      io.disconnect();
      document.documentElement.classList.remove('reveal-on');
    };
  }, []);
}
