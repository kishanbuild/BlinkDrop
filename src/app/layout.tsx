import { Analytics } from "@vercel/analytics/react";
import type { Metadata, Viewport } from "next";
import { Inter, Sora, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const sora = Sora({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-sora",
});
const plex = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-plex",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#000000",
};

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "BlinkDrop — Encrypted File, Code & Note Sharing",
    template: "%s | BlinkDrop",
  },
  description:
    "Drop files, code snippets, or Markdown notes with client-side AES-256-GCM encryption, offline-generated QR codes, and short URLs—no sign-up required.",
  keywords: [
    "BlinkDrop",
    "encrypted file sharing",
    "AES-256-GCM",
    "QR code file transfer",
    "code snippet sharing",
    "zero-knowledge file share",
    "Next.js",
  ],
  authors: [{ name: "Kishan Patel", url: "https://github.com/thekishandev" }],
  creator: "Kishan Patel",
  publisher: "BlinkDrop",
  robots: { index: true, follow: true },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: siteUrl,
    title: "BlinkDrop — Encrypted File, Code & Note Sharing",
    description:
      "Browser-side AES-256-GCM encrypted file drops, multi-language code snippets, and Markdown notes with short links and QR codes.",
    siteName: "BlinkDrop",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "BlinkDrop Preview",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "BlinkDrop — Share Files in a Blink",
    description:
      "Upload & share encrypted files, code, and notes via short link or QR code without sign-ups.",
    images: ["/og-image.png"],
    creator: "@thekishandev",
    site: "@thekishandev",
  },
  icons: {
    icon: [
      { rel: "icon", url: "/favicon.ico" },
      { rel: "icon", sizes: "32x32", url: "/favicon-32x32.png" },
      { rel: "icon", sizes: "16x16", url: "/favicon-16x16.png" },
    ],
  },
  manifest: "/site.webmanifest",
  category: "Technology",
  applicationName: "BlinkDrop",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "BlinkDrop",
    applicationCategory: "UtilitiesApplication",
    operatingSystem: "All",
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    author: { "@type": "Person", name: "Kishan Patel", url: "https://github.com/thekishandev" },
    description:
      "Zero-signup encrypted file, code snippet, and Markdown note sharing platform with local QR generation and short URLs.",
    url: siteUrl,
  };

  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body
        className={`${inter.variable} ${sora.variable} ${plex.variable} font-body bg-black text-white antialiased`}
      >
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        {children}
        <Analytics />
      </body>
    </html>
  );
}
