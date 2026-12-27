import type { MetadataRoute } from "next";
import { allGuides } from "@/data/seo-pages";
export default function sitemap(): MetadataRoute.Sitemap {
  const base=(process.env.NEXT_PUBLIC_SITE_URL||"https://blinkdrop.app").replace(/\/$/,""); const core=["","/nearby","/code-snippets","/txt-share","/security"];
  return [...core.map((path)=>({url:`${base}${path}`,changeFrequency:path===""?"weekly" as const:"monthly" as const,priority:path===""?1:.8})),...allGuides.map((guide)=>({url:`${base}/${guide.prefix}/${guide.slug}`,changeFrequency:"monthly" as const,priority:.7}))];
}
