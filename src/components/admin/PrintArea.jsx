import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

// Content that only appears on paper. It's rendered straight into <body>, and while printing
// everything else on the page is hidden (see .admin-print-area in Admin.css).
export default function PrintArea({ children }) {
  // A detached element of our own, attached to <body> while this is on screen
  const [host] = useState(() => {
    const el = document.createElement('div');
    el.className = 'admin-print-area';
    return el;
  });

  useEffect(() => {
    document.body.appendChild(host);
    return () => host.remove();
  }, [host]);

  return createPortal(children, host);
}
