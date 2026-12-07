import { useEffect, useState } from 'react';

// Phone = below Carbon md (42rem). Shared by every component that changes layout by viewport.
export const PHONE_QUERY = '(max-width: 41.98rem)';
// Desktop = Carbon lg (66rem) and up. The app shell starts its side nav expanded from here.
export const DESKTOP_QUERY = '(min-width: 66rem)';

function canMatch(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function';
}

// Live answer to one media query. Without matchMedia (jsdom, very old browsers) the answer is false.
export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState<boolean>(() => canMatch() && window.matchMedia(query).matches);

  useEffect(() => {
    if (!canMatch()) return undefined;
    const media = window.matchMedia(query);
    const onChange = () => setMatches(media.matches);
    onChange();
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, [query]);

  return matches;
}

export function useIsPhone(): boolean {
  return useMediaQuery(PHONE_QUERY);
}

export function useIsDesktop(): boolean {
  return useMediaQuery(DESKTOP_QUERY);
}
