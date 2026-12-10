import { useState } from 'react';
import { Eye, EyeOff, Palette, Truck, PackageSearch, Heart } from 'lucide-react';
import { useStoreSettings } from '../../hooks/useStoreOptions';
import './Auth.css';

const perks = (freeShippingOver) => [
  { icon: <Palette size={17} />, text: 'Free customization on any design' },
  { icon: <Truck size={17} />, text: `Free shipping on orders over ₹${freeShippingOver}` },
  { icon: <PackageSearch size={17} />, text: 'Track your orders live' },
  { icon: <Heart size={17} />, text: 'Save favourites to your wishlist' },
];

/**
 * Shared shell for the login, register and forgot-password pages.
 * tone: 'teal' | 'yellow' | 'pink' — colour of the card shadow and brand panel.
 * aside: show the brand panel next to the form on desktop.
 * icon: optional icon shown instead of the logo above the title.
 */
export const AuthLayout = ({ tone = 'teal', aside = false, asideTitle, asideText, icon, title, subtitle, children }) => {
  const { freeShippingOver } = useStoreSettings();
  return (
    <div className={`auth-page is-${tone}`}>
      <div className={`auth-card${aside ? ' has-aside' : ''}`}>
        {aside && (
          <div className="auth-aside">
            <img src="/logo.png" alt="CoverMania" className="auth-aside-logo" />
            <div>
              <h2>{asideTitle}</h2>
              <p>{asideText}</p>
            </div>
            <ul className="auth-perks">
              {perks(freeShippingOver).map(({ icon: perkIcon, text }) => (
                <li key={text}><span className="auth-perk-icon">{perkIcon}</span>{text}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="auth-main">
          <div className="auth-head">
            {icon ? <div className="auth-head-icon">{icon}</div> : <img src="/logo.png" alt="CoverMania" className="auth-logo" />}
            <h1 className="auth-title">{title}</h1>
            {subtitle && <p className="auth-subtitle">{subtitle}</p>}
          </div>
          {children}
        </div>
      </div>
    </div>
  );
};

export const AuthField = ({ id, label, ...inputProps }) => (
  <div className="auth-field">
    <label className="auth-label" htmlFor={id}>{label}</label>
    <input id={id} className="auth-input" {...inputProps} />
  </div>
);

export const PasswordField = ({ id, label, ...inputProps }) => {
  const [visible, setVisible] = useState(false);
  return (
    <div className="auth-field">
      <label className="auth-label" htmlFor={id}>{label}</label>
      <div className="auth-password">
        <input id={id} className="auth-input" type={visible ? 'text' : 'password'} {...inputProps} />
        <button
          type="button"
          className="auth-eye"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? 'Hide password' : 'Show password'}
          aria-pressed={visible}
        >
          {visible ? <EyeOff size={20} /> : <Eye size={20} />}
        </button>
      </div>
    </div>
  );
};
