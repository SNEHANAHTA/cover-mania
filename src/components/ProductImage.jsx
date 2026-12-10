import { cloudinaryUrl } from '../utils/cloudinary';

// <img> for product photos. Current photos are WooCommerce media URLs and are used as they are;
// photos saved before the switch go through Cloudinary with the right size and format for where
// they're shown (see utils/cloudinary.js). If a photo can't load, the caller's onError decides what
// to show (e.g. ProductCard's title placeholder).
//   size: 'thumb' (small previews) | 'card' (tiles) | 'full' (gallery), for the Cloudinary photos
export default function ProductImage({ src, size = 'full', alt = '', ...props }) {
  return <img {...props} alt={alt} src={cloudinaryUrl(src, size)} />;
}
