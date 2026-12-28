import type { Metadata } from "next";
import { CodeStudio } from "@/features/studio/CodeStudio";
import { SITE_NAME, absoluteUrl } from "@/lib/site";

const title = "Encrypted Code Snippets";
const description =
  "Share syntax-highlighted code with client-side AES-256-GCM encryption, expiring links, and offline QR codes. A private encrypted pastebin with no sign-up.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/code-snippets" },
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    url: absoluteUrl("/code-snippets"),
    title: `${title} · ${SITE_NAME}`,
    description,
  },
  twitter: {
    card: "summary_large_image",
    title: `${title} · ${SITE_NAME}`,
    description,
  },
};

export default function CodeSnippetsPage() {
  return (
    <main className="px-4 py-12 md:px-8">
      <CodeStudio />
    </main>
  );
}
