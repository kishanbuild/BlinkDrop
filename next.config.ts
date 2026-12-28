import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=()" },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
];

const immutableCache = [
  { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  images: {
    formats: ["image/avif", "image/webp"],
  },
  async headers() {
    return [
      {
        source: "/sw.js",
        headers: [
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Content-Security-Policy", value: "default-src 'self'; script-src 'self'" },
        ],
      },
      {
        source: "/open",
        headers: [{ key: "Cache-Control", value: "no-store" }],
      },
      { source: "/favicon.svg", headers: immutableCache },
      { source: "/favicon.ico", headers: immutableCache },
      { source: "/favicon-16x16.png", headers: immutableCache },
      { source: "/favicon-32x32.png", headers: immutableCache },
      { source: "/icon.svg", headers: immutableCache },
      { source: "/logo-dark.svg", headers: immutableCache },
      { source: "/logo-light.svg", headers: immutableCache },
      { source: "/:path*", headers: securityHeaders },
    ];
  },
};

export default nextConfig;
