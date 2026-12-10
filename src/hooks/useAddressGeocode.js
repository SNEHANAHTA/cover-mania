import { useEffect, useState } from 'react';

const DEBOUNCE_MS = 900;
const MIN_QUERY_LENGTH = 8;

// Finds a free-text address on the map (OpenStreetMap Nominatim) once typing pauses.
// status: 'idle' (query too short) | 'loading' | 'found' | 'not-found' | 'error'
export function useAddressGeocode(query) {
  const [position, setPosition] = useState(null);
  // only ever set from the debounced lookup; 'idle' and the first 'loading' are derived below
  const [phase, setPhase] = useState('idle');

  const trimmed = query.trim();
  const tooShort = trimmed.length < MIN_QUERY_LENGTH;

  useEffect(() => {
    if (tooShort) return undefined;

    // set once the query has moved on, so a slow answer for an older query is ignored
    let stale = false;
    const timer = setTimeout(async () => {
      setPhase('loading');
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(trimmed)}`
        );
        const data = await res.json();
        if (stale) return;

        if (data && data.length > 0) {
          setPosition([parseFloat(data[0].lat), parseFloat(data[0].lon)]);
          setPhase('found');
        } else {
          setPhase('not-found');
        }
      } catch {
        if (!stale) setPhase('error');
      }
    }, DEBOUNCE_MS);

    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [trimmed, tooShort]);

  // Derived during render, so the effect never has to set state synchronously
  const status = tooShort ? 'idle' : phase === 'idle' ? 'loading' : phase;

  return { position, status };
}
