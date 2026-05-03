export {
  APP_AREA_PREFIXES,
  APP_HOME_PATH,
  PROTECTED_APP_PREFIXES,
  buildAppUrl,
  envAppHost,
  envMarketingHost,
  fallbackMarketingHostFromApp,
  getSafeRedirectPath,
  isAppAreaPath,
  isAppHostConfigured,
  isOnAppHost,
  isProtectedPath,
  navigateToApp,
  normalizeAppPath,
  redirectToAppHostIfNeeded,
} from "@/lib/appDomain";

export type { PublicRuntimeConfig } from "@/lib/publicRuntimeConfig";
export {
  getBrowserPublicRuntimeConfig,
  getServerPublicRuntimeConfig,
} from "@/lib/publicRuntimeConfig";

export { Analytics } from "./analytics";
export type {
  AnalyticsEventName,
  FunnelEvent,
  ProductEvent,
  EventProperties,
} from "./analytics";

export {
  signInWithEmail,
  signOut,
  signUpWithEmail,
  resetPasswordForEmail,
} from "./auth";
