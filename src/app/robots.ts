import type { MetadataRoute } from "next";
export default function robots(): MetadataRoute.Robots {
  const base=process.env.NEXT_PUBLIC_SITE_URL||"https://blinkdrop.app"; const allow=["/"]; const disallow=["/api/","/share-target","/share-target-ui","/open?","/*.json"];
  return {rules:[{userAgent:"*",allow,disallow},...["GPTBot","ClaudeBot","PerplexityBot","Google-Extended"].map((userAgent)=>({userAgent,allow:["/","/nearby","/security","/transfer/","/alternatives/","/use-cases/","/llms.txt","/llms-full.txt"],disallow:["/api/","/share-target","/share-target-ui"]}))],sitemap:`${base}/sitemap.xml`,host:base};
}
