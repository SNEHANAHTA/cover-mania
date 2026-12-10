import { useEffect, useId, useRef, useState } from 'react';
import { Check, Link2, Mail, Share, Share2 } from 'lucide-react';
import { FacebookIcon, TelegramIcon, WhatsAppIcon, XIcon } from './PdpIcons';

const enc = encodeURIComponent;

// Older browsers and plain-http addresses (e.g. a LAN IP) have no navigator.clipboard,
// and some block it; fall back to the classic hidden-textarea copy
const copyText = async (text) => {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return;
    } catch {
      // fall through to the fallback below
    }
  }
  const field = document.createElement('textarea');
  field.value = text;
  field.setAttribute('readonly', '');
  field.style.position = 'fixed';
  field.style.opacity = '0';
  document.body.appendChild(field);
  field.select();
  const ok = document.execCommand('copy');
  field.remove();
  if (!ok) throw new Error('Copy failed');
};

// "Share" + icon button that opens a small panel: share to apps, or copy the link
const ShareMenu = ({ url, title }) => {
  const [open, setOpen] = useState(false);
  const [copyState, setCopyState] = useState('idle'); // idle | copied | failed
  const rootRef = useRef(null);
  const buttonRef = useRef(null);
  const panelId = useId();
  const canNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const text = `Check out ${title} on CoverMania`;
  const targets = [
    { key: 'whatsapp', label: 'WhatsApp', icon: <WhatsAppIcon />, href: `https://wa.me/?text=${enc(`${text} ${url}`)}` },
    { key: 'facebook', label: 'Facebook', icon: <FacebookIcon />, href: `https://www.facebook.com/sharer/sharer.php?u=${enc(url)}` },
    { key: 'x', label: 'X', icon: <XIcon />, href: `https://twitter.com/intent/tweet?text=${enc(text)}&url=${enc(url)}` },
    { key: 'telegram', label: 'Telegram', icon: <TelegramIcon />, href: `https://t.me/share/url?url=${enc(url)}&text=${enc(text)}` },
    { key: 'email', label: 'Email', icon: <Mail size={16} strokeWidth={2.2} />, href: `mailto:?subject=${enc(title)}&body=${enc(`${text}: ${url}`)}` },
  ];

  // Close on outside click or Escape
  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (e) => {
      if (!rootRef.current?.contains(e.target)) setOpen(false);
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  // "Link copied" goes back to "Copy link" after a moment
  useEffect(() => {
    if (copyState === 'idle') return undefined;
    const timer = setTimeout(() => setCopyState('idle'), 2200);
    return () => clearTimeout(timer);
  }, [copyState]);

  const handleCopy = async () => {
    try {
      await copyText(url);
      setCopyState('copied');
    } catch {
      setCopyState('failed');
    }
  };

  const handleNativeShare = async () => {
    try {
      await navigator.share({ title, text, url });
      setOpen(false);
    } catch {
      // the shopper closed the share sheet; keep the panel open
    }
  };

  return (
    <div className="pdp-share" ref={rootRef}>
      <button
        ref={buttonRef}
        type="button"
        className={`pdp-share-btn${open ? ' is-open' : ''}`}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((v) => !v)}
      >
        <span>Share</span>
        <span className="pdp-share-icon"><Share2 size={14} strokeWidth={2.2} /></span>
      </button>

      {open && (
        <div className="pdp-share-panel" id={panelId} role="dialog" aria-label="Share this product">
          <div className="pdp-share-title">Share this design</div>
          <div className="pdp-share-grid">
            {targets.map(({ key, label, icon, href }) => (
              <a
                key={key}
                href={href}
                className={`pdp-share-target is-${key}`}
                {...(key === 'email' ? {} : { target: '_blank', rel: 'noopener noreferrer' })}
                onClick={() => setOpen(false)}
              >
                <span className="pdp-share-target-icon">{icon}</span>
                <span>{label}</span>
              </a>
            ))}
            {canNativeShare && (
              <button type="button" className="pdp-share-target is-more" onClick={handleNativeShare}>
                <span className="pdp-share-target-icon"><Share size={16} strokeWidth={2.2} /></span>
                <span>More apps</span>
              </button>
            )}
          </div>

          <div className="pdp-share-copy">
            <span className="pdp-share-url" title={url}>{url.replace(/^https?:\/\//, '')}</span>
            <button
              type="button"
              className={`pdp-share-copy-btn${copyState === 'copied' ? ' is-copied' : ''}`}
              onClick={handleCopy}
            >
              {copyState === 'copied'
                ? <><Check size={15} strokeWidth={2.6} /> Copied</>
                : <><Link2 size={15} strokeWidth={2.4} /> Copy link</>}
            </button>
          </div>
          <div className="pdp-share-status" role="status" aria-live="polite">
            {copyState === 'copied' && <span className="visually-hidden">Link copied to clipboard</span>}
            {copyState === 'failed' && <span className="pdp-share-error">Couldn't copy. Select the link above and copy it.</span>}
          </div>
        </div>
      )}
    </div>
  );
};

export default ShareMenu;
