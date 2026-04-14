export interface PublicRuntimeConfig {
  supabaseUrl: string;
  supabaseAnonKey: string;
  appOrigin: string;
  marketingOrigin: string;
  posthogHost: string;
  posthogProjectToken: string;
}

const ENV_MAP: Record<keyof PublicRuntimeConfig, string> = {
  supabaseUrl: "NEXT_PUBLIC_SUPABASE_URL",
  supabaseAnonKey: "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  appOrigin: "NEXT_PUBLIC_APP_ORIGIN",
  marketingOrigin: "NEXT_PUBLIC_MARKETING_ORIGIN",
  posthogHost: "NEXT_PUBLIC_POSTHOG_HOST",
  posthogProjectToken: "NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN",
};

export function getServerPublicRuntimeConfig(): PublicRuntimeConfig {
  const config: Record<string, string> = {};
  for (const [key, envKey] of Object.entries(ENV_MAP)) {
    config[key] = process.env[envKey] || "";
  }
  return config as unknown as PublicRuntimeConfig;
}

declare global {
  interface Window {
    __PAWSADA_PUBLIC_CONFIG__?: PublicRuntimeConfig;
  }
}

export function getBrowserPublicRuntimeConfig(): PublicRuntimeConfig {
  if (typeof window !== "undefined" && window.__PAWSADA_PUBLIC_CONFIG__) {
    return window.__PAWSADA_PUBLIC_CONFIG__;
  }

  if (typeof process !== "undefined") {
    const config: Record<string, string> = {};
    let hasAny = false;
    for (const [key, envKey] of Object.entries(ENV_MAP)) {
      const val = process.env[envKey] || "";
      config[key] = val;
      if (val) hasAny = true;
    }
    if (hasAny) return config as unknown as PublicRuntimeConfig;
  }

  return {
    supabaseUrl: "",
    supabaseAnonKey: "",
    appOrigin: "",
    marketingOrigin: "",
    posthogHost: "",
    posthogProjectToken: "",
  };
}
