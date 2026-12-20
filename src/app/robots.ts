import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const base = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/dashboard", "/sign-in", "/reset-password", "/book/confirmation", "/api"] },
    sitemap: `${base}/sitemap.xml`,
  };
}
