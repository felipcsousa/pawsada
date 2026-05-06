import * as React from "react";

const MOBILE_BREAKPOINT = 768;
const LG_BREAKPOINT = 1024;

export function useIsMobileNullable() {
  const [isMobile, setIsMobile] = React.useState<boolean | undefined>(undefined);

  React.useEffect(() => {
    const mql = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT - 1}px)`);
    const onChange = () => {
      setIsMobile(window.innerWidth < MOBILE_BREAKPOINT);
    };
    mql.addEventListener("change", onChange);
    setIsMobile(window.innerWidth < MOBILE_BREAKPOINT);
    return () => mql.removeEventListener("change", onChange);
  }, []);

  return isMobile;
}

export function useIsMobile() {
  const isMobile = useIsMobileNullable();
  return !!isMobile;
}

/**
 * Returns true when viewport is below the Tailwind `lg` breakpoint (1024px).
 * Use this for "drawer vs persistent aside" decisions so tablet widths
 * (768–1023px) also get the Drawer treatment.
 */
export function useIsBelowLgNullable() {
  const [isBelowLg, setIsBelowLg] = React.useState<boolean | undefined>(undefined);

  React.useEffect(() => {
    const mql = window.matchMedia(`(max-width: ${LG_BREAKPOINT - 1}px)`);
    const onChange = () => {
      setIsBelowLg(window.innerWidth < LG_BREAKPOINT);
    };
    mql.addEventListener("change", onChange);
    setIsBelowLg(window.innerWidth < LG_BREAKPOINT);
    return () => mql.removeEventListener("change", onChange);
  }, []);

  return isBelowLg;
}

export function useIsBelowLg() {
  const isBelowLg = useIsBelowLgNullable();
  return !!isBelowLg;
}

function useMediaQuery(query: string) {
  const [matches, setMatches] = React.useState<boolean>(false);

  React.useEffect(() => {
    const mql = window.matchMedia(query);
    const onChange = () => {
      setMatches(mql.matches);
    };
    mql.addEventListener("change", onChange);
    setMatches(mql.matches);
    return () => mql.removeEventListener("change", onChange);
  }, [query]);

  return matches;
}
