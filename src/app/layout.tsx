import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Geist, Geist_Mono } from "next/font/google";
import { AppProvider } from "@/components/providers";
import { AppShell } from "@/components/AppShell";
import "./globals.css";

const geist = Geist({ subsets: ["latin"], variable: "--font-geist-sans", display: "swap" });
const geistMono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono", display: "swap" });
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://blinkdrop.app";
export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "BlinkDrop — Direct P2P & Encrypted File Sharing", template: "%s · BlinkDrop" },
  description: "Cross-platform P2P file sharing and zero-signup AES-256-GCM encrypted drops for files, code, and Markdown. No account required.",
  applicationName: "BlinkDrop",
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
      { url: "/favicon.ico" },
    ],
    apple: [{ url: "/apple-icon", sizes: "180x180", type: "image/png" }],
  },
  keywords: ["cross-platform P2P file sharing", "AirDrop alternative for Windows and Android", "encrypted file sharing no signup", "send files with QR code", "encrypted pastebin"],
  appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: "BlinkDrop" },
  formatDetection: { telephone: false },
  openGraph: { type: "website", siteName: "BlinkDrop", title: "Share directly or drop encrypted.", description: "Peer-to-peer nearby transfer and encrypted global links. No sign-up required." },
  twitter: { card: "summary_large_image" },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: [{ media: "(prefers-color-scheme: dark)", color: "#09090B" }, { media: "(prefers-color-scheme: light)", color: "#FAFAFA" }] };
const themeScript = `try{const t=localStorage.getItem('blinkdrop:theme');const l=t==='light'||(!t&&matchMedia('(prefers-color-scheme: light)').matches);document.documentElement.classList.toggle('light',l);document.documentElement.classList.toggle('dark',!l)}catch(e){document.documentElement.classList.add('dark')}`;
export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="en" className="dark" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{ __html: themeScript }}/></head><body className={`${geist.variable} ${geistMono.variable}`}><AppProvider><AppShell>{children}</AppShell></AppProvider></body></html>;
}
