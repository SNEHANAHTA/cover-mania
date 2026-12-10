// Gallery entries are { src, thumb, alt }: src is the large image, thumb a smaller copy for
// thumbnails and cards. Imported products carry a full `images` list; products added in the
// admin panel only have a single `image` URL, which is also kept first if it isn't in the list.
export const galleryImages = (product) => {
  const list = (product.images || [])
    .map((img) => (typeof img === 'string' ? { src: img } : img))
    .filter((img) => img?.src);
  const main = product.image;
  if (main && !list.some((img) => img.src === main || img.thumb === main)) list.unshift({ src: main });
  return list;
};
