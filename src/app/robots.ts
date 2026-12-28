import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

const AI_CRAWLERS = ["GPTBot", "ClaudeBot", "PerplexityBot", "Google-Extended"] as const;

export default function robots(): MetadataRoute.Robots {
  const disallow = ["/api/", "/share-target", "/share-target-ui", "/open?", "/*.json"];

  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/"],
        disallow,
      },
      ...AI_CRAWLERS.map((userAgent) => ({
        userAgent,
        allow: [
          "/",
          "/nearby",
          "/security",
          "/transfer/",
          "/alternatives/",
          "/use-cases/",
          "/llms.txt",
          "/llms-full.txt",
        ],
        disallow: ["/api/", "/share-target", "/share-target-ui"],
      })),
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
