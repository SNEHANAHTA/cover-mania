import { useRef, useState } from 'react';
import { Button, Form } from 'react-bootstrap';
import { ArrowLeft, ArrowRight, ImagePlus, Link2, X } from 'lucide-react';
import { useAdminRequest } from '../../hooks/useAdminApi';

import ProductImage from '../ProductImage';
const MAX_BYTES = 8 * 1024 * 1024;

// A product's photo gallery: upload from the computer or add by link, reorder, remove.
// The first photo is the main one (cards, cart). `images` is [{ src, thumb?, alt? }].
export default function ProductPhotos({ images, onChange, title }) {
  const request = useAdminRequest();
  const fileInput = useRef(null);
  const [uploading, setUploading] = useState(0);
  const [error, setError] = useState('');
  const [url, setUrl] = useState('');

  const upload = async (files) => {
    setError('');
    const list = [...files];
    const tooBig = list.filter((f) => f.size > MAX_BYTES);
    if (tooBig.length) setError(`${tooBig.map((f) => f.name).join(', ')} ${tooBig.length === 1 ? 'is' : 'are'} over 8 MB.`);
    const ok = list.filter((f) => f.size <= MAX_BYTES);
    setUploading((n) => n + ok.length);
    for (const file of ok) {
      try {
        const { src } = await request('/uploads', { method: 'POST', body: file });
        onChange((prev) => [...prev, { src, alt: title || '' }]);
      } catch (err) {
        setError(`${file.name}: ${err.message}`);
      } finally {
        setUploading((n) => n - 1);
      }
    }
    if (fileInput.current) fileInput.current.value = '';
  };

  const addUrl = () => {
    const src = url.trim();
    if (!/^(\/|https?:\/\/)/i.test(src)) {
      setError('Links must start with https:// (or / for a photo on this site).');
      return;
    }
    onChange((prev) => [...prev, { src, alt: title || '' }]);
    setUrl('');
    setError('');
  };

  const move = (index, by) => onChange((prev) => {
    const next = [...prev];
    const [img] = next.splice(index, 1);
    next.splice(index + by, 0, img);
    return next;
  });

  const remove = (index) => onChange((prev) => prev.filter((_, i) => i !== index));

  return (
    <div className="mb-3" role="group" aria-labelledby="product-photos-label">
      <div id="product-photos-label" className="form-label fw-bold small text-uppercase">Photos *</div>
      {images.length > 0 && (
        <ol className="admin-photo-grid list-unstyled">
          {images.map((img, i) => (
            <li key={`${img.src}-${i}`} className={i === 0 ? 'is-main' : ''}>
              <ProductImage src={img.thumb || img.src} size="thumb" alt={img.alt || `Photo ${i + 1}`} />
              {i === 0 && <span className="admin-photo-main">Main</span>}
              <div className="admin-photo-tools">
                <button type="button" aria-label={`Move photo ${i + 1} left`} disabled={i === 0} onClick={() => move(i, -1)}><ArrowLeft size={14} /></button>
                <button type="button" aria-label={`Move photo ${i + 1} right`} disabled={i === images.length - 1} onClick={() => move(i, 1)}><ArrowRight size={14} /></button>
                <button type="button" aria-label={`Remove photo ${i + 1}`} className="is-remove" onClick={() => remove(i)}><X size={14} /></button>
              </div>
            </li>
          ))}
        </ol>
      )}

      <div className="d-flex flex-wrap gap-2 align-items-center">
        <Button variant="ink" size="sm" className="d-inline-flex align-items-center gap-2" disabled={uploading > 0} onClick={() => fileInput.current?.click()}>
          <ImagePlus size={16} /> {uploading > 0 ? `Uploading ${uploading}…` : 'Upload photos'}
        </Button>
        <input
          ref={fileInput}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
          multiple
          hidden
          onChange={(e) => upload(e.target.files)}
        />
        <div className="d-flex flex-grow-1 gap-2 admin-photo-url">
          <Form.Control
            size="sm"
            className="customizer-select"
            placeholder="…or paste a photo link"
            aria-label="Photo link"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addUrl(); } }}
          />
          <Button variant="ink-outline" size="sm" className="d-inline-flex align-items-center gap-1" onClick={addUrl} disabled={!url.trim()}>
            <Link2 size={14} /> Add
          </Button>
        </div>
      </div>
      <Form.Text className="d-block">JPG, PNG, WebP, GIF or AVIF, up to 8 MB each. The first photo is the main one.</Form.Text>
      {error && <p className="small text-danger fw-bold mt-1 mb-0" role="alert">{error}</p>}
    </div>
  );
}
