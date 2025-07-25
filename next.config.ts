import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      // Ensure static files are served properly
      {
        source: '/favicon.ico',
        destination: '/favicon.ico',
      },
      {
        source: '/favicon-16x16.png',
        destination: '/favicon-16x16.png',
      },
      {
        source: '/favicon-32x32.png',
        destination: '/favicon-32x32.png',
      },
      {
        source: '/site.webmanifest',
        destination: '/site.webmanifest',
      },
      {
        source: '/robots.txt',
        destination: '/robots.txt',
      },
    ];
  },
  experimental: {
    serverActions: {
      allowedOrigins: ['localhost:3000']
    }
  }
};

export default nextConfig;
