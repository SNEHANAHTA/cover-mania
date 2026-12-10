// Cleans product description HTML down to the few tags the product page styles (paragraphs,
// headings, lists, bold, italic, links, dividers). Used by the WordPress import and by the admin
// product form, so both end up with the same kind of HTML. Everything else is unwrapped (its text is
// kept) or, for scripts, styles, iframes and the like, removed with its content.

const NAMED_ENTITIES = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—', hellip: '…',
  lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”', times: '×', rarr: '→', larr: '←', bull: '•', copy: '©', reg: '®',
};

export const decodeEntities = (s = '') =>
  s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, ent) => {
    if (ent[0] !== '#') return NAMED_ENTITIES[ent.toLowerCase()] ?? match;
    const code = ent[1].toLowerCase() === 'x' ? parseInt(ent.slice(2), 16) : parseInt(ent.slice(1), 10);
    return Number.isFinite(code) ? String.fromCodePoint(code) : match;
  });

// Block tags become spaces, inline tags (<strong>, <a> …) just disappear
export const textOf = (html = '') =>
  decodeEntities(
    html.replace(/<\/?(?:p|div|li|ul|ol|h\d|br|hr|article|section)\b[^>]*>/gi, ' ').replace(/<[^>]+>/g, '')
  ).replace(/\s+/g, ' ').trim();

// Allowed tags besides headings (tag -> tag we keep)
const KEEP = {
  p: 'p', ul: 'ul', ol: 'ol', li: 'li', strong: 'strong', b: 'strong', em: 'em', i: 'em', br: 'br', hr: 'hr', a: 'a',
};

// Headings, as written in the admin form: the product page uses h1 for the title and h2 for its
// sections, so a description only has h3 (heading) and h4 (subheading)
export const ADMIN_HEADINGS = { h1: 'h3', h2: 'h3', h3: 'h3', h4: 'h4', h5: 'h4', h6: 'h4' };

// Starting one of these closes an open paragraph, as browsers do when they read HTML
const CLOSES_P = new Set(['p', 'h3', 'h4', 'ul', 'ol', 'li', 'hr']);

const VOID_TAGS = new Set(['br', 'hr', 'img', 'input', 'meta', 'link', 'source', 'wbr']);
const DROP_WITH_CONTENT = new Set(['script', 'style', 'iframe', 'noscript', 'svg', 'form', 'template']);

// Links typed in the admin form: in-app paths (/shop, /product/…) and web, email or phone links
export function safeHref(rawHref) {
  const href = decodeEntities(String(rawHref).trim());
  if (/^\/(?!\/)/.test(href)) return /[\s<>"]/.test(href) ? null : href;
  let url;
  try {
    url = new URL(href);
  } catch {
    return null;
  }
  return ['http:', 'https:', 'mailto:', 'tel:'].includes(url.protocol) ? url.href : null;
}

// `rewriteHref(href)` returns the link to keep, or null to drop the link and keep its text.
// `headings` maps h1-h6 to the heading tags kept.
export function sanitizeHtml(html, { rewriteHref = safeHref, headings = ADMIN_HEADINGS } = {}) {
  const keepTags = { ...KEEP, ...headings };
  html = html.replace(/<!--[\s\S]*?-->/g, '');
  const out = [];
  const open = []; // kept tags currently open, e.g. ['ul', 'li']
  const dropped = []; // tags we unwrap, kept so their closing tag is skipped too
  let dropDepth = 0;
  let last = 0;

  const pushText = (text) => {
    if (dropDepth === 0 && text) out.push(text.replace(/</g, '&lt;'));
  };

  for (const m of html.matchAll(/<(\/?)([a-zA-Z][a-zA-Z0-9]*)([^>]*)>/g)) {
    pushText(html.slice(last, m.index));
    last = m.index + m[0].length;
    const closing = m[1] === '/';
    const tag = m[2].toLowerCase();
    const attrs = m[3];

    if (DROP_WITH_CONTENT.has(tag)) {
      if (closing) dropDepth = Math.max(0, dropDepth - 1);
      else if (!/\/\s*$/.test(attrs)) dropDepth++;
      continue;
    }
    if (dropDepth > 0) continue;

    const keep = keepTags[tag];
    if (!keep) continue;

    if (closing) {
      if (tag === 'a' && dropped.at(-1) === 'a') { dropped.pop(); continue; }
      const at = open.lastIndexOf(keep);
      if (at === -1) continue;
      while (open.length > at) out.push(`</${open.pop()}>`);
      continue;
    }

    if (CLOSES_P.has(keep)) {
      const at = open.lastIndexOf('p');
      if (at !== -1) while (open.length > at) out.push(`</${open.pop()}>`);
    }

    if (keep === 'br' || keep === 'hr') { out.push(`<${keep}>`); continue; }
    if (VOID_TAGS.has(tag)) continue;

    if (keep === 'a') {
      const hrefMatch = attrs.match(/href\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
      const href = hrefMatch ? rewriteHref(hrefMatch[1] ?? hrefMatch[2]) : null;
      if (!href) { dropped.push('a'); continue; }
      const external = /^(https?:|mailto:|tel:)/.test(href);
      const safe = href.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
      out.push(external ? `<a href="${safe}" target="_blank" rel="noopener noreferrer">` : `<a href="${safe}">`);
      open.push('a');
      continue;
    }

    out.push(`<${keep}>`);
    open.push(keep);
  }
  pushText(html.slice(last));
  while (open.length) out.push(`</${open.pop()}>`);

  let clean = out.join('');
  // Tidy up: empty elements, repeated/edge dividers, whitespace between blocks
  for (let prev = ''; prev !== clean; ) {
    prev = clean;
    clean = clean
      .replace(/<(p|li|strong|em|h3|h4|a)(?: [^>]*)?>(?:\s|&nbsp;|&#160;|<br>)*<\/\1>/g, '')
      .replace(/<(ul|ol)>\s*<\/\1>/g, '');
  }
  clean = clean
    .replace(/\s*\n\s*/g, '\n')
    .replace(/(?:<hr>\s*){2,}/g, '<hr>\n')
    .replace(/^(?:\s|<hr>|<br>)+|(?:\s|<hr>|<br>)+$/g, '')
    .replace(/<(\/?)(p|h3|h4|ul|ol|li|hr)>/g, (tag, slash, name) =>
      slash || name === 'hr' ? `${tag}\n` : `\n${tag}`)
    .replace(/\n{2,}/g, '\n')
    .trim();

  // Lists whose items already start with an emoji or tick (✔ 👉 🎨 …) get no bullet points
  clean = clean.replace(/<ul>([\s\S]*?)<\/ul>/g, (list, inner) => {
    const items = [...inner.matchAll(/<li>([\s\S]*?)<\/li>/g)].map((x) => textOf(x[1]));
    const plain = items.length > 0 && items.every((t) => /^[^\p{L}\p{N}"'“‘(]/u.test(t));
    return plain ? `<ul class="is-plain">${inner}</ul>` : list;
  });
  return clean;
}

// The admin form's long description -> { html } to store ('' when there's no text left) or { error }
export const MAX_DESCRIPTION_LENGTH = 30000;
export const cleanDescription = (value) => {
  const raw = String(value ?? '');
  const tooLong = { error: `The long description is too long (at most ${MAX_DESCRIPTION_LENGTH.toLocaleString('en-IN')} characters)` };
  // Pasted markup can be much longer than the text it holds, so the raw limit is looser
  if (raw.length > MAX_DESCRIPTION_LENGTH * 4) return tooLong;
  const html = sanitizeHtml(raw);
  return html.length > MAX_DESCRIPTION_LENGTH ? tooLong : { html };
};

// Search tags: trimmed, spaces collapsed, no repeats (ignoring case)
export const MAX_TAGS = 50;
export const MAX_TAG_LENGTH = 60;
export const cleanTags = (value) => {
  const list = Array.isArray(value) ? value : String(value ?? '').split(',');
  const seen = new Set();
  const tags = [];
  for (const raw of list) {
    const tag = String(raw ?? '').replace(/\s+/g, ' ').trim().slice(0, MAX_TAG_LENGTH);
    if (!tag || seen.has(tag.toLowerCase())) continue;
    seen.add(tag.toLowerCase());
    tags.push(tag);
    if (tags.length === MAX_TAGS) break;
  }
  return tags;
};
