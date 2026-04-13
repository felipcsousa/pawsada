import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_APP_ORIGIN || "https://pawsada.com";

  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/hotel/"],
        disallow: ["/today", "/calendar", "/reservations", "/clients", "/settings", "/public-page", "/onboarding", "/inbox", "/profile", "/auth/"],
      },
      {
        userAgent: "Googlebot",
        allow: ["/", "/hotel/"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
