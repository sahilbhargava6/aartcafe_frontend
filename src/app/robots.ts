import type { MetadataRoute } from "next";

// robots.txt: search engines may visit the shop, not the dashboard or personal pages, and are
// pointed to the sitemap listing every product
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/dashboard", "/cart", "/wishlist", "/signin", "/signup", "/track-order"],
    },
    sitemap: "https://www.aartcafe.com/sitemap.xml",
    host: "https://www.aartcafe.com",
  };
}
