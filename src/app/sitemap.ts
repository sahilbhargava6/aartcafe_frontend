import type { MetadataRoute } from "next";

// sitemap.xml: tells Google every page worth showing in search, including each product page.
// Rebuilt at most once an hour, so new products are listed without a redeploy.
export const revalidate = 3600;

const SITE = "https://www.aartcafe.com";
const API = "https://aartcafe-backend-production-rjudvs.laravel.cloud/api";

type ApiProduct = { slug?: string | null; updated_at?: string | null; is_active?: boolean | null };

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages: MetadataRoute.Sitemap = [
    { url: SITE, changeFrequency: "daily", priority: 1 },
    { url: `${SITE}/shop`, changeFrequency: "daily", priority: 0.9 },
    { url: `${SITE}/wedding-celebration`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE}/festive-specials`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE}/special-offers`, changeFrequency: "weekly", priority: 0.7 },
    { url: `${SITE}/shop/wedding-frames`, changeFrequency: "weekly", priority: 0.7 },
    { url: `${SITE}/faqs`, changeFrequency: "monthly", priority: 0.4 },
  ];

  try {
    const res = await fetch(`${API}/products`, { next: { revalidate: 3600 } });
    const products: ApiProduct[] = res.ok ? await res.json() : [];
    if (Array.isArray(products)) {
      for (const p of products) {
        if (!p.slug || p.is_active === false) continue;
        pages.push({
          url: `${SITE}/shop/${encodeURIComponent(p.slug)}`,
          ...(p.updated_at ? { lastModified: new Date(p.updated_at) } : {}),
          changeFrequency: "weekly",
          priority: 0.6,
        });
      }
    }
  } catch {
    // The shop's own pages are still listed if the product list can't be loaded
  }
  return pages;
}
