import type { MetadataRoute } from "next";
import { allGuides } from "@/data/seo-pages";
import { SITE_URL } from "@/lib/site";

const CORE_ROUTES = ["", "/nearby", "/code-snippets", "/txt-share", "/security"] as const;

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();

  return [
    ...CORE_ROUTES.map((path) => ({
      url: `${SITE_URL}${path}`,
      lastModified,
      changeFrequency: path === "" ? ("weekly" as const) : ("monthly" as const),
      priority: path === "" ? 1 : 0.8,
    })),
    ...allGuides.map((guide) => ({
      url: `${SITE_URL}/${guide.prefix}/${guide.slug}`,
      lastModified,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
  ];
}
