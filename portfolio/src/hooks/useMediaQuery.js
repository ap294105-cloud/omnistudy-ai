import { useState, useEffect } from 'react';
import { useAppStore } from '../store/useAppStore';

export function useMediaQuery(query = '(max-width: 768px)') {
  const [matches, setMatches] = useState(false);

  useEffect(() => {
    const mql = window.matchMedia(query);
    const handler = (e) => setMatches(e.matches);
    setMatches(mql.matches);
    mql.addEventListener('change', handler);
    return () => mql.removeEventListener('change', handler);
  }, [query]);

  return matches;
}

export function useMobileDetect() {
  const setMobile = useAppStore((s) => s.setMobile);
  const isMobile = useMediaQuery('(max-width: 768px)');

  useEffect(() => {
    setMobile(isMobile);
  }, [isMobile, setMobile]);

  return isMobile;
}
