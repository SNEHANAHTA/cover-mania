import { decodeEntities, sanitizeHtml, textOf } from './richText.js';

// Turns a WooCommerce product description into what the product page shows: the store-wide footer
// sections are cut off, the HTML is cleaned down to the tags the page styles, links into the
// WordPress store point at the matching page of this app, and a "Design Specifications" list
// becomes the page's spec card. Used by the live catalogue (woocommerce.js) and by
// scripts/import-wordpress.js.

// Every product description ends with the same store-wide sections. The product page renders
// its own versions of these, so only the part written for each design is kept.
const FOOTER_MARKERS = [
  /Explore more styles from our collection/i,
  /Free Custom Phone Case Design/i,
  /Why Choose Our Custom Cases/i,
  /🛒\s*Call to Action/i,
  /Images are for illustration purposes/i,
];

export function cutSharedFooter(html) {
  const hits = FOOTER_MARKERS.map((re) => html.search(re)).filter((i) => i >= 0);
  if (!hits.length) return { html, footer: '' };
  const marker = Math.min(...hits);
  // Back up to the start of the block that contains the marker
  const before = html.slice(0, marker);
  const blockStart = Math.max(...['<h1', '<h2', '<h3', '<h4', '<p', '<ul', '<div'].map((t) => before.lastIndexOf(t)));
  const cut = blockStart >= 0 ? blockStart : marker;
  return { html: html.slice(0, cut), footer: html.slice(cut) };
}

// Headings move down a level: the product page already uses h1 for the title and h2 for its sections
export const WORDPRESS_HEADINGS = { h1: 'h3', h2: 'h3', h3: 'h4', h4: 'h4', h5: 'h4', h6: 'h4' };

// A link in a description -> where it should go in this app (null drops the link, keeping its text).
// site: the store's address (https://covermania.in); slugs: the product slugs this app shows.
export function rewriteHref(rawHref, { site, slugs }) {
  let url;
  try {
    url = new URL(decodeEntities(rawHref.trim()), site);
  } catch {
    return null;
  }
  if (!['http:', 'https:', 'mailto:', 'tel:'].includes(url.protocol)) return null;
  const siteHost = new URL(site).host.replace(/^www\./, '');
  if (url.host.replace(/^www\./, '') !== siteHost) return url.href;

  // Links into the WordPress store -> the matching page in this app
  const parts = url.pathname.split('/').filter(Boolean);
  if (parts[0] === 'product' && parts[1]) return slugs.has(parts[1]) ? `/product/${parts[1]}` : '/shop';
  if (parts[0] === 'product-category' || parts[0] === 'product-tag') {
    const last = parts[parts.length - 1] || '';
    if (/spider/i.test(last)) return '/search?s=spider';
    if (/anime/i.test(last)) return '/search?s=anime';
    return '/shop';
  }
  const pages = {
    shop: '/shop', cart: '/cart', checkout: '/checkout', 'my-account': '/account',
    'contact-us': '/contact', contact: '/contact', 'about-us': '/about', about: '/about',
    'refund_returns': '/refund', 'refund-policy': '/refund', 'shipping-policy': '/shipping',
    'terms-and-conditions': '/terms', 'cookie-policy': '/cookie',
  };
  return pages[parts[0]] ?? '/';
}

// A "Design Specifications" style list of short "Label: value" items becomes the product page's
// spec card. Anything that doesn't fit that shape stays in the description as written.
const SPEC_HEADING = /specification|product details|design details/i;

export function extractSpecs(html) {
  const headingThenList = /<(h3|h4)>((?:(?!<\/?h[34]>)[\s\S])*?)<\/\1>\s*<ul(?: class="is-plain")?>([\s\S]*?)<\/ul>/g;
  for (const m of html.matchAll(headingThenList)) {
    if (!SPEC_HEADING.test(textOf(m[2]))) continue;
    const items = [...m[3].matchAll(/<li>([\s\S]*?)<\/li>/g)].map((x) => textOf(x[1]));
    const specs = items
      .map((text) => text.match(/^([^:]{2,40}):\s*(.+)$/))
      .filter(Boolean)
      .map(([, label, value]) => ({ label: label.replace(/^[^\p{L}\p{N}]+/u, '').trim(), value: value.trim() }));
    if (specs.length >= 2 && specs.length === items.length && specs.every((s) => s.label && s.value.length <= 90)) {
      const rest = html
        .replace(m[0], '')
        .replace(/(?:<hr>\s*){2,}/g, '<hr>\n')
        .replace(/\n{2,}/g, '\n')
        .replace(/^(?:\s|<hr>)+|(?:\s|<hr>)+$/g, '')
        .trim();
      return { specs, html: rest };
    }
  }
  return { specs: [], html };
}

// WooCommerce description HTML -> { descriptionHtml, specs, footerCut }
export function cleanDescription(rawHtml, { site, slugs }) {
  const { html: ownPart, footer } = cutSharedFooter(rawHtml || '');
  const clean = sanitizeHtml(ownPart, { rewriteHref: (href) => rewriteHref(href, { site, slugs }), headings: WORDPRESS_HEADINGS });
  const { specs, html } = extractSpecs(clean);
  return { descriptionHtml: html || null, specs, footerCut: Boolean(footer) };
}
