// Small inline icons and payment marks used on the product details page.

export const InstagramIcon = (props) => (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true" {...props}>
    <rect x="3" y="3" width="18" height="18" rx="5" />
    <circle cx="12" cy="12" r="4.2" />
    <circle cx="17.4" cy="6.6" r="0.6" fill="currentColor" />
  </svg>
);

export const FacebookIcon = (props) => (
  <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" {...props}>
    <path fill="currentColor" d="M13.5 24V13.1h3.7l.5-4.3h-4.2V6.1c0-1.2.4-2.1 2.2-2.1h2.3V.2C17.6.1 16.3 0 14.8 0c-3.3 0-5.5 2-5.5 5.6v3.2H5.6v4.3h3.7V24h4.2z" />
  </svg>
);

export const WhatsAppIcon = (props) => (
  <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" {...props}>
    <path fill="currentColor" d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z" />
  </svg>
);

export const XIcon = (props) => (
  <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" {...props}>
    <path fill="currentColor" d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z" />
  </svg>
);

export const TelegramIcon = (props) => (
  <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" {...props}>
    <path fill="currentColor" d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z" />
  </svg>
);

/* ---------- Payment marks (Guaranteed Checkout) ---------- */
export const PaymentMarks = () => (
  <div className="pdp-payments" aria-label="Accepted payment methods">
    <span className="pdp-pay" title="Mastercard">
      <svg width="26" height="16" viewBox="0 0 26 16" aria-hidden="true">
        <circle cx="8" cy="8" r="8" fill="#eb001b" />
        <circle cx="18" cy="8" r="8" fill="#f79e1b" />
        <path d="M13 1.8a8 8 0 0 1 0 12.4a8 8 0 0 1 0-12.4z" fill="#ff5f00" />
      </svg>
    </span>
    <span className="pdp-pay is-apple" title="Apple Pay">
      <svg width="10" height="12" viewBox="0 0 14 17" aria-hidden="true">
        <path fill="#000" d="M11.6 9.1c0-2.1 1.7-3.1 1.8-3.2-1-1.4-2.5-1.6-3-1.6-1.3-.1-2.5.8-3.2.8s-1.7-.8-2.8-.7C3 4.4 1.7 5.2 1 6.5c-1.5 2.6-.4 6.4 1.1 8.5.7 1 1.5 2.2 2.6 2.1 1 0 1.4-.7 2.7-.7s1.6.7 2.7.7c1.1 0 1.8-1 2.5-2.1.8-1.2 1.1-2.3 1.1-2.4 0 0-2.1-.8-2.1-3.5zM9.5 3c.6-.7 1-1.7.9-2.7-.9 0-1.9.6-2.5 1.3-.6.6-1 1.6-.9 2.6 1 .1 1.9-.5 2.5-1.2z" />
      </svg>
      Pay
    </span>
    <span className="pdp-pay is-visa" title="Visa">VISA</span>
    <span className="pdp-pay is-amex" title="American Express"><span>AMEX</span></span>
    <span className="pdp-pay" title="PayPal">
      <svg width="14" height="16" viewBox="0 0 14 16" aria-hidden="true">
        <path fill="#003087" d="M4.2 0h5.1c2.6 0 4 1.4 3.6 3.6-.5 2.7-2.4 4-5 4H6.3l-.9 5.2H1.9L4.2 0z" />
        <path fill="#009cde" d="M5.6 3.2h4.9c1.9.4 2.5 1.6 2.2 3.3-.5 2.6-2.3 3.9-4.9 3.9H6.8l-.9 5.3H2.5l3.1-12.5z" opacity="0.9" />
      </svg>
    </span>
    <span className="pdp-pay is-stripe" title="Stripe">stripe</span>
    <span className="pdp-pay is-clearpay" title="Clearpay">
      clearpay
      <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true" style={{ marginLeft: 2 }}>
        <path d="M1 3.5h7L6 1.5M9 6.5H2l2 2" fill="none" stroke="#000" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  </div>
);

/* ---------- Offer logos ---------- */
export const TataNeuLogo = () => (
  <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
    <defs>
      <linearGradient id="pdp-neu" x1="0" y1="1" x2="1" y2="0">
        <stop offset="0" stopColor="#6b2cf5" />
        <stop offset="0.5" stopColor="#ff3d6e" />
        <stop offset="1" stopColor="#ffa31a" />
      </linearGradient>
    </defs>
    <path d="M4 17V4l11 12V3" fill="none" stroke="url(#pdp-neu)" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const SuperMoneyLogo = () => (
  <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
    <rect width="20" height="20" rx="4" fill="#5b4cf5" />
    <path d="M6 8.2a4.2 4.2 0 0 1 7.3-1.6M14 11.8a4.2 4.2 0 0 1-7.3 1.6" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" />
    <path d="M13.8 4.6v2.5h-2.5M6.2 15.4v-2.5h2.5" fill="none" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const AxisLogo = () => (
  <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
    <path d="M10 2 1 18h5.2L10 11z" fill="#ae275f" />
    <path d="M10 11l3.8 7H19L13.4 8z" fill="#ae275f" opacity="0.85" />
  </svg>
);
