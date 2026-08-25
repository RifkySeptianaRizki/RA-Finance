"use client";

import * as React from "react";

/**
 * Returns true when the given media query matches. SSR-safe: starts false and
 * updates after mount. Used to switch between bottom sheet (mobile) and
 * centered dialog (desktop).
 */
export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = React.useState(false);

  React.useEffect(() => {
    const media = window.matchMedia(query);
    const update = () => setMatches(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, [query]);

  return matches;
}

/** Convenience: desktop is >= 768px (Tailwind `md`). */
export function useIsDesktop() {
  return useMediaQuery("(min-width: 768px)");
}
