import { NavigateFunction } from "react-router-dom";

const envAppOrigin = import.meta.env.VITE_APP_ORIGIN as string | undefined;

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

const appHost = (() => {
  try {
    const url = new URL(resolvedOrigin);
    return url.host || null;
  } catch {
    return null;
  }
})();

const normalizePath = (path: string) => (path.startsWith("/") ? path : `/${path}`);

export const isAppHostConfigured = Boolean(envAppOrigin && appHost);

export const buildAppUrl = (path: string) => `${resolvedOrigin}${normalizePath(stripAppPrefix(path))}`;

export const isOnAppHost = () => {
  if (!appHost || typeof window === "undefined") return true;
  return window.location.host === appHost;
};

const APP_AREA_PREFIXES = [
  "/app",
  "/auth",
  "/onboarding",
  "/today",
  "/calendar",
  "/inbox",
  "/profile",
  "/public-page",
];

export const APP_HOME_PATH = "/today";

export const normalizeAppPath = (path: string) => stripAppPrefix(normalizePath(path));

export const isAppAreaPath = (pathname: string) =>
  APP_AREA_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));

export const navigateToApp = (
  path: string,
  options?: {
    replace?: boolean;
    navigate?: NavigateFunction;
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
