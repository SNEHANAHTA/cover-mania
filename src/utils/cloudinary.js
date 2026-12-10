// Product photos now come from WooCommerce: /api/products gives full URLs on the store's media
// library (https://covermania.in/wp-content/uploads/…), already resized by WordPress, and those are
// returned unchanged here.
//
// Cloudinary is only used for photos saved before the switch, which still appear in old orders and
// in carts kept in the browser. VITE_CLOUDINARY_CLOUD_NAME (see .env.local) is needed for those:
//  - Imported products kept their original paths (/products/<slug>/<file>.webp). The same files were
//    uploaded to the root of the Cloudinary account under their own names, so a photo's public ID
//    is its file name without the extension.
//  - Photos uploaded in the admin are stored as full Cloudinary URLs (…/image/upload/v123/abc.jpg).
// Both get the same resizing and format options. Anything else is returned unchanged.

const CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
const BASE = CLOUD_NAME ? `https://res.cloudinary.com/${CLOUD_NAME}/image/upload` : '';

// Widths per use. Thumbs are shown at up to ~100px (cart, drawers, admin), so 200 covers 2x screens;
// cards and the gallery thumbnails use the 600px copies. `full` keeps the original 1024px photo.
export const IMAGE_WIDTHS = { thumb: 200, card: 600, full: null };

export const isCloudinaryReady = Boolean(BASE);

// f_auto: AVIF/WebP/JPEG per browser. q_auto: Cloudinary picks the quality.
// c_limit: only ever scales down, never up.
export function cloudinaryUrl(src, size = 'full') {
  if (!BASE || typeof src !== 'string') return src;
  const width = IMAGE_WIDTHS[size];
  const transform = width ? `f_auto,q_auto,w_${width},c_limit` : 'f_auto,q_auto';

  // Admin upload: insert the options after /upload/ (f_auto overrides the file extension)
  if (src.startsWith(`${BASE}/`)) return `${BASE}/${transform}/${src.slice(BASE.length + 1)}`;

  if (!src.startsWith('/products/')) return src;
  const file = src.slice(src.lastIndexOf('/') + 1);
  const publicId = file.replace(/\.[a-z0-9]+$/i, '');
  return `${BASE}/${transform}/${encodeURIComponent(publicId)}`;
}
