import { useEffect, useRef } from 'react';

const POLL_MS = 12000;
const MIN_GAP_MS = 4000;

/** Refetch while the tab is visible. Skips bursts so mount + focus do not double-fetch. */
export function useFantasyLiveRefresh(enabled, refresh) {
  const refreshRef = useRef(refresh);
  refreshRef.current = refresh;

  useEffect(() => {
    if (!enabled) return undefined;
    let last = 0;
    const run = () => {
      if (document.visibilityState !== 'visible') return;
      const now = Date.now();
      if (now - last < MIN_GAP_MS) return;
      last = now;
      refreshRef.current();
    };
    const id = window.setInterval(run, POLL_MS);
    document.addEventListener('visibilitychange', run);
    window.addEventListener('focus', run);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', run);
      window.removeEventListener('focus', run);
    };
  }, [enabled]);
}
