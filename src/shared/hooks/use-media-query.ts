import { useState, useEffect } from "react";

export function useMediaQuery(query: string): boolean {
  // Initialize eagerly so we never render with a stale value on the first pass.
  const [matches, setMatches] = useState(() =>
    typeof window !== "undefined" ? window.matchMedia(query).matches : false
  );

  useEffect(() => {
    const media = window.matchMedia(query);
    // Keep in sync with subsequent changes only (no synchronous setState here).
    const listener = () => setMatches(media.matches);
    media.addEventListener("change", listener);
    return () => media.removeEventListener("change", listener);
  }, [query]);

  return matches;
}
