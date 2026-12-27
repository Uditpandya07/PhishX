import { SITE_URL } from "../site/rooms";

export default function robots() {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", "/classic", "/account", "/admin", "/reset-password"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
