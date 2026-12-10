import React, { useEffect, useRef } from 'react';
import { useDispatch } from 'react-redux';
import { googleLogin } from '../store/authSlice';
import { loadGoogleScript } from '../utils/loadGoogle';

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;

// Google Identity Services expects initialize() once per page load
let initialized = false;

// text: 'signin_with' | 'signup_with' | 'continue_with' (Google's button label presets)
const GoogleSignInButton = ({ text = 'continue_with' }) => {
  const containerRef = useRef(null);
  const dispatch = useDispatch();

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return;
    let cancelled = false;
    let observer;

    loadGoogleScript().then((loaded) => {
      const el = containerRef.current;
      if (cancelled || !loaded || !el) return;
      if (!initialized) {
        window.google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: (response) => dispatch(googleLogin(response.credential)),
        });
        initialized = true;
      }

      // Google renders a fixed-width button (200–400px), so re-render it when the form width changes
      let lastWidth = 0;
      const render = () => {
        const width = Math.max(200, Math.min(Math.floor(el.offsetWidth), 400));
        if (Math.abs(width - lastWidth) < 8) return;
        lastWidth = width;
        window.google.accounts.id.renderButton(el, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          shape: 'rectangular',
          text,
          width,
        });
      };
      render();
      observer = new ResizeObserver(render);
      observer.observe(el);
    });

    return () => { cancelled = true; observer?.disconnect(); };
  }, [dispatch, text]);

  // Hide entirely until a client ID is configured, rather than showing a broken button
  if (!GOOGLE_CLIENT_ID) return null;

  return (
    <>
      <div className="auth-divider">or</div>
      <div ref={containerRef} className="auth-google" />
    </>
  );
};

export default GoogleSignInButton;
