import type { Metadata } from "next";
import { MarkdownStudio } from "@/features/studio/MarkdownStudio";
import { SITE_NAME, absoluteUrl } from "@/lib/site";

const title = "Encrypted Markdown Notepad";
const description =
  "Write and preview GitHub-flavored Markdown, then share an AES-256-GCM encrypted note behind an expiring short link or QR code.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/txt-share" },
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    url: absoluteUrl("/txt-share"),
    title: `${title} · ${SITE_NAME}`,
    description,
  },
  twitter: {
    card: "summary_large_image",
    title: `${title} · ${SITE_NAME}`,
    description,
  },
};

export default function MarkdownPage() {
  return (
    <main className="px-4 py-12 md:px-8">
      <MarkdownStudio />
    </main>
  );
}
