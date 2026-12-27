import type { Metadata } from "next";
import { MarkdownStudio } from "@/features/studio/MarkdownStudio";
export const metadata: Metadata = { title: "Encrypted Markdown Notepad", description: "Write and preview GitHub-flavored Markdown, then share an AES-256-GCM encrypted note behind an expiring short link or QR code.", alternates: { canonical: "/txt-share" } };
export default function MarkdownPage() { return <main className="px-4 py-12 md:px-8"><MarkdownStudio/></main>; }
