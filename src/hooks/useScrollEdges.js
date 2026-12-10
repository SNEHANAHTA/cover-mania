import { useCallback, useEffect, useRef, useState } from 'react';

// For a horizontally scrolling element: can it scroll further towards the start / the end?
// Used to show fade edges only where there's more to see.
//   const [ref, { atStart, atEnd }] = useScrollEdges();
export default function useScrollEdges() {
  const ref = useRef(null);
  const [edges, setEdges] = useState({ atStart: true, atEnd: true });

  const measure = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const atStart = el.scrollLeft <= 2;
    const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 2;
    setEdges((prev) => (prev.atStart === atStart && prev.atEnd === atEnd ? prev : { atStart, atEnd }));
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    // The observer also fires once right away, which takes the first measurement.
    // Children are observed too, so late-loading fonts that widen the content are caught.
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    Array.from(el.children).forEach((child) => observer.observe(child));
    el.addEventListener('scroll', measure, { passive: true });
    return () => {
      observer.disconnect();
      el.removeEventListener('scroll', measure);
    };
  }, [measure]);

  return [ref, edges];
}
