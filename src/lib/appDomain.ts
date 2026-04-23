const envAppOrigin = (typeof process !== "undefined" && process.env.NEXT_PUBLIC_APP_ORIGIN) || "";
const envMarketingOrigin =
  (typeof process !== "undefined" && process.env.NEXT_PUBLIC_MARKETING_ORIGIN) || "";

const stripTrailingSlash = (value: string) => value.replace(/\/$/, "");
const stripAppPrefix = (value: string) =>
  value === "/app" ? "/" : value.replace(/^\/app(\/|$)/, "/");

const getWindowOrigin = () => (typeof window !== "undefined" ? window.location.origin : "");

const resolveAppOrigin = () => {
  if (envAppOrigin) {
    return stripTrailingSlash(envAppOrigin);
  }
  return getWindowOrigin();
};

const resolvedOrigin = resolveAppOrigin();

const extractHost = (origin: string) => {
  try {
    return origin ? new URL(origin).host : null;
  } catch {
    return null;
  }
};

const appHost = (() => {
  try {
    const url = new URL(resolvedOrigin);
    return url.host || null;
  } catch {
    return null;
  }
})();

export const envAppHost = extractHost(envAppOrigin);
export const envMarketingHost = extractHost(envMarketingOrigin);
export const fallbackMarketingHostFromApp = (host: string | null) =>
  host && host.startsWith("app.") ? host.replace(/^app\./, "") : null;

const normalizePath = (path: string) => (path.startsWith("/") ? path : `/${path}`);

export const isAppHostConfigured = Boolean(envAppOrigin && appHost);

export const buildAppUrl = (path: string) => `${resolvedOrigin}${normalizePath(stripAppPrefix(path))}`;

export const isOnAppHost = () => {
  if (!appHost || typeof window === "undefined") return true;
  return window.location.host === appHost;
};

export const APP_AREA_PREFIXES = [
  "/app",
  "/auth",
  "/onboarding",
  "/today",
  "/calendar",
  "/reservations",
  "/clients",
  "/public-page",
  "/settings",
];

/**
 * Routes that require authentication (a subset of APP_AREA_PREFIXES).
 * `/auth` and `/onboarding` are explicitly excluded as they handle unauthenticated users.
 */
export const PROTECTED_APP_PREFIXES = [
  "/today",
  "/calendar",
  "/reservations",
  "/clients",
  "/public-page",
  "/settings",
  "/onboarding",
];

export const isProtectedPath = (pathname: string) =>
  PROTECTED_APP_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));

export const APP_HOME_PATH = "/today";

export const normalizeAppPath = (path: string) => stripAppPrefix(normalizePath(path));

export const isAppAreaPath = (pathname: string) =>
  APP_AREA_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));

export const getSafeRedirectPath = (nextParam?: string | null, fallback = APP_HOME_PATH) => {
  if (!nextParam) return normalizeAppPath(fallback);

  try {
    const decoded = decodeURIComponent(nextParam);

    // Ignore absolute URLs to avoid open redirects
    if (/^https?:\/\//i.test(decoded)) {
      return normalizeAppPath(fallback);
    }

    // Explicitly block protocol-relative URLs (e.g., //evil.com or \\evil.com)
    // as well as multiple slashes/backslashes that can bypass URL parsing
    if (/^[/\\]{2,}/.test(decoded)) {
      return normalizeAppPath(fallback);
    }

    const url = new URL(decoded.startsWith("/") ? `http://app.local${decoded}` : decoded, "http://app.local");

    // Ensure protocol is http/https to avoid javascript: attacks
    if (url.protocol !== "http:" && url.protocol !== "https:") {
      return normalizeAppPath(fallback);
    }

    let pathOnly = url.pathname;

    // Collapse consecutive slashes to prevent bypasses like /\evil.com
    pathOnly = pathOnly.replace(/\/+/g, "/");

    if (!isAppAreaPath(pathOnly)) {
      return normalizeAppPath(fallback);
    }

    return normalizeAppPath(`${pathOnly}${url.search}${url.hash}`);
  } catch {
    return normalizeAppPath(fallback);
  }
};

interface NavigateOptions {
  replace?: boolean;
}

export const navigateToApp = (
  path: string,
  options?: {
    replace?: boolean;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    navigate?: (path: string, options?: any) => void;
  }
) => {
  const normalizedPath = normalizeAppPath(path);
  const shouldStayInSpa = isOnAppHost() || !isAppHostConfigured;

  if (shouldStayInSpa && options?.navigate) {
    options.navigate(normalizedPath, { replace: options.replace });
    return;
  }

  const targetUrl = buildAppUrl(normalizedPath);
  if (options?.replace) {
    window.location.replace(targetUrl);
  } else {
    window.location.assign(targetUrl);
  }
};

export const redirectToAppHostIfNeeded = (overridePath?: string) => {
  if (!isAppHostConfigured || typeof window === "undefined") return false;

  const currentPath =
    overridePath ??
    `${window.location.pathname}${window.location.search}${window.location.hash}`;

  if (!appHost || window.location.host === appHost) return false;

  const targetUrl = buildAppUrl(normalizeAppPath(currentPath));
  window.location.replace(targetUrl);
  return true;
};
