import type { Metadata } from "next";
import { HeroSection } from "@/components/HeroSection";
import { MarketingContent } from "@/components/MarketingContent";
import { homeFaqs } from "@/data/faqs";
import { howToSteps } from "@/data/how-to";
import {
  AUTHOR_NAME,
  GITHUB_PROFILE_URL,
  GITHUB_REPO_URL,
  SITE_NAME,
  SITE_URL,
  X_PROFILE_URL,
  absoluteUrl,
} from "@/lib/site";

export const metadata: Metadata = {
  title: "BlinkDrop — Share Directly or Drop Encrypted",
  description:
    "Send files and folders peer-to-peer over your network, or seal up to 50 MB of files, code, and Markdown with AES-256-GCM behind expiring short links and offline QR codes.",
  alternates: { canonical: "/" },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "SoftwareApplication",
      "@id": `${SITE_URL}/#software`,
      name: SITE_NAME,
      url: SITE_URL,
      applicationCategory: "UtilitiesApplication",
      operatingSystem: "Web, iOS, Android, Windows, macOS, Linux",
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      author: {
        "@type": "Person",
        name: AUTHOR_NAME,
        url: GITHUB_PROFILE_URL,
        sameAs: [GITHUB_PROFILE_URL, X_PROFILE_URL],
      },
      description:
        "Cross-platform peer-to-peer file sharing and zero-signup AES-256-GCM encrypted drops.",
      featureList: [
        "WebRTC P2P files and folders",
        "AES-256-GCM BLKD envelopes",
        "Offline QR codes",
        "Expiring and burn-after-view links",
        "Encrypted code and Markdown sharing",
      ],
      speakable: { "@type": "SpeakableSpecification", cssSelector: ["h1", "section > div > p"] },
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      name: SITE_NAME,
      url: SITE_URL,
      inLanguage: "en",
    },
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: SITE_NAME,
      url: SITE_URL,
      logo: absoluteUrl("/icon"),
      sameAs: [GITHUB_REPO_URL, GITHUB_PROFILE_URL, X_PROFILE_URL],
    },
    {
      "@type": "HowTo",
      name: "Share and verify a file with BlinkDrop",
      step: howToSteps.map((step, index) => ({
        "@type": "HowToStep",
        position: index + 1,
        name: step.name,
        text: step.text,
      })),
    },
    {
      "@type": "FAQPage",
      mainEntity: homeFaqs.map(([question, answer]) => ({
        "@type": "Question",
        name: question,
        acceptedAnswer: { "@type": "Answer", text: answer },
      })),
    },
  ],
};

export default function HomePage() {
  return (
    <main>
      <HeroSection />
      <MarketingContent />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
    </main>
  );
}
