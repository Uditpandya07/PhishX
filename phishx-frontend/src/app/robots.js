const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://phishx.com").replace(/\/$/, "");

export default function robots() {
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/phyloc"],
      disallow: "/api/",
    },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
