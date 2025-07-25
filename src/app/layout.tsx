import { Analytics } from "@vercel/analytics/react";
import type { Metadata, Viewport } from "next";
import { Inter, Sora, IBM_Plex_Mono } from 'next/font/google'
import "./globals.css";

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' })
const sora = Sora({ subsets: ['latin'], weight: ['600', '700'], variable: '--font-sora' })
const plex = IBM_Plex_Mono({ subsets: ['latin'], weight: ['400', '500'], variable: '--font-plex' })

// Separate viewport configuration
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: "#000000",
};
export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'),
  title: {
    default: "BlinkDrop - Share Files in a Blink.",
    template: "%s | BlinkDrop"
  },
  description: "Share files instantly with BlinkDrop. Secure, fast, and easy-to-use file sharing platform with QR code support and instant downloads.",
  keywords: [
    "file share online",
    "online file sharing",
    "file share qr",
    "file share qrcode",
    "toffeshare",
    "filetransfer",
    "file transfer fast",
    "online qrcode file transfer",
    "file sharing",
    "secure file transfer",
    "quick share",
    "QR code sharing",
    "instant file upload",
    "cloud storage",
    "file hosting",
    "secure file hosting",
    "send large files",
    "privacy-focused file sharing",
    "high-speed file transfer",
    "file transfer app",
    "large file transfer online",
    "file sharing with QR code",
    "peer-to-peer file sharing",
    "secure file transfer for business",
    "encrypted file sharing",
    "one-click file sharing",
    "instant document transfer",
    "large file upload",
    "mobile file sharing",
    "best online file sharing",
    "file transfer with QR code",
    "document sharing online",
    "send files without email",
    "file storage and sharing",
    "cloud file transfer",
    "file sharing for teams",
    "unlimited file sharing",
    "no-login file sharing",
    "business file transfer",
    "file sharing with password",
    "file sharing for enterprises",
    "share files instantly",
    "file transfer via QR code",
    "share documents online",
    "fastest file transfer tool",
    "anonymous file sharing",
    "privacy-first file sharing",
    "share files with QR code",
    "instant file link sharing",
    "cross-device file transfer",
    "send files instantly",
    "file storage platform",
    "quick file transfer app",
    "file sharing platform",
    "personal file sharing",
    "secure data transfer",
    "easy file transfer online",
    "send large files quickly",
    "transfer large files safely",
    "share files with no limit",
    "secure cloud storage",
    "password-protected sharing",
    "file transfer without signup",
    "transfer files fast and secure",
    "file sharing without size limits",
    "quick and easy file sharing",
    "best file sharing for privacy",
    "digital file transfer",
    "collaborative file sharing",
    "high-speed file uploader",
    "secure file backup",
    "file transfer for remote teams",
    "file sharing made simple",
    "file storage and sharing app",
    "share files without registration",
    "reliable file transfer platform"
  ],
  authors: [
    {
      name: "Kishan Patel",
      url: "https://github.com/Kishan-Patel-dev/",
    }
  ],
  creator: "Kishan Patel",
  publisher: "BlinkDrop",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
    },
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
    title: "BlinkDrop - Share Files in a Blink.",
    description: "Share files instantly with BlinkDrop. Secure, fast, and easy-to-use file sharing platform with QR code support.",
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
    title: "BlinkDrop - Share Files in a Blink.",
    description: "Share files instantly with BlinkDrop. Secure, fast, and easy-to-use file sharing platform with QR code support and instant downloads.",
    images: ["/og-image.png"],
    creator: "@Kishan_Patel-dev",
    site: "@Kishan_Patel-dev",
  },
  icons: {
    icon: [
      { rel: "icon", url: "/favicon.ico" },
      { rel: "icon", sizes: "32x32", url: "/favicon-32x32.png" },
      { rel: "icon", type: "image/svg+xml", url: "/favicon.svg" },
    ],
    apple: "/apple-touch-icon.png",
  },
  manifest: "/site.webmanifest",
  category: "Technology",
  formatDetection: {
    telephone: false,
  },
  verification: {
    google: "your-google-site-verification-code",
  },
  applicationName: "BlinkDrop",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "BlinkDrop",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta charSet="UTF-8" />
        <meta name="language" content="English" />
        <meta name="author" content="Kishan Patel" />
        <meta name="rating" content="General" />
        <meta name="description" content="BlinkDrop lets you instantly share files across devices via QR code or short URL — no signup required." />
        <meta name="keywords" content="file sharing, QR transfer, short URL, no signup file share, BlinkDrop" />
        <meta name="robots" content="index, follow" />
        <meta property="og:title" content="BlinkDrop – Instantly Share Files via QR or URL" />
        <meta property="og:description" content="No signup. Just drop files and share instantly with a QR code or short link." />
        <meta property="og:image" content="/og-image.png" />
        <meta property="og:url" content="https://blinkdrop.vercel.app/" />
        <meta property="og:type" content="website" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="BlinkDrop – Instantly Share Files" />
        <meta name="twitter:description" content="Upload & share files instantly via QR code or short link. No signup needed." />
        <meta name="twitter:image" content="/og-image.png" />
        <meta httpEquiv="Content-Security-Policy" content="upgrade-insecure-requests" />
        <meta name="theme-color" content="#000000" />

        <link rel="icon" href="/favicon.ico" />
        <link rel="preload" href="/og-image.png" as="image" />
        {/* JSON-LD for SEO */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "SoftwareApplication",
              name: "BlinkDrop",
              applicationCategory: "FileTransferApplication",
              operatingSystem: "All",
              offers: {
                "@type": "Offer",
                price: "0",
                priceCurrency: "USD"
              },
              publisher: {
                "@type": "Organization",
                name: "BlinkDrop"
              },
              description: "BlinkDrop lets you instantly share files across devices via QR or short URL—no signup needed.",
              url: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"
            })
          }}
        />
      </head>

      <body className={`${inter.variable} ${sora.variable} ${plex.variable} font-body bg-black text-white`}>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
