<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./public/logo-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="./public/logo-light.svg" />
  <img src="./public/logo-dark.svg" alt="BlinkDrop" width="220" />
</picture>

### Direct P2P & Zero-Signup Encrypted File Sharing

[![Next.js 16](https://img.shields.io/badge/Next.js-16-000000?style=flat-square&logo=nextdotjs)](https://nextjs.org/)
[![React 19](https://img.shields.io/badge/React-19-149ECA?style=flat-square&logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![WebRTC DTLS](https://img.shields.io/badge/P2P-WebRTC_DTLS-10B981?style=flat-square)](https://webrtc.org/)
[![Web Crypto AES-256-GCM](https://img.shields.io/badge/Encryption-AES--256--GCM-10B981?style=flat-square)](https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto)
[![Tailwind CSS v4](https://img.shields.io/badge/Tailwind_CSS-v4-38BDF8?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)

[Live Demo](https://blinkdrop.vercel.app/) · [GitHub](https://github.com/kishanbuild/) · [X (@kishanbuild)](https://x.com/kishanbuild) · [Interactive Walkthrough](./public/blinkdrop-demo.gif)

</div>

<p align="center">
  <img src="./public/Preview.png" alt="BlinkDrop landing hero and encrypted drop workbench" width="100%" />
</p>

---

## Overview

**BlinkDrop** combines two complementary transfer planes inside one monochrome, keyboard-first workspace — **zero sign-up required**:

1. **Nearby (P2P)** — Direct browser-to-browser transfers over **WebRTC DataChannels (DTLS)** with **Supabase Realtime** signaling (plus a `BroadcastChannel` fallback for local dev), IPv6 `/64` Wi-Fi subnet room matching, auto-joined 6-digit QR pairing rooms, universal camera & image QR scanning (`BarcodeDetector` + lazy `jsQR` fallback), ICE candidate queueing, direct clipboard/text delivery with one-click Copy, 64 KiB chunking with backpressure, file ACK/retry recovery, OPFS streaming writes, and honest `getStats()` transport badges.
2. **Global Link (Encrypted Vault)** — Asynchronous encrypted drops up to **50 MB** using **BLKD v1 AES-256-GCM** envelopes sealed in the browser, lossless JSZip folder bundling, expiring short links (`1h / 24h / 7d / 30d`), burn-after-view, 6-digit pickup codes, creator revoke tokens, local offline QR codes, and optional server-gated **WebAuthn passkeys** or **Resend email OTP invites**.

---

## Walkthrough

<p align="center">
  <img src="./public/blinkdrop-demo.gif" alt="BlinkDrop product walkthrough animation" width="100%" />
</p>

---

## Core Surfaces

<p align="center">
  <img src="./public/StudioModes.png" alt="BlinkDrop Nearby P2P, Code Studio, Markdown Studio, and Feature Bento" width="100%" />
</p>

| Surface | Capabilities | Key Modules |
| --- | --- | --- |
| **Nearby P2P (`/nearby`)** | LAN (IPv4 & IPv6 `/64`) & cross-network WebRTC DataChannel radar, auto-joined 6-digit code / QR rooms, `BarcodeDetector` + `jsQR` camera & image QR scanner, trusted-device policy, direct text/clipboard send | [`NearbyCanvas`](./src/features/p2p/NearbyCanvas.tsx), [`PairModal`](./src/features/p2p/PairModal.tsx), [`useNearby`](./src/features/p2p/useNearby.ts), [`signaling.ts`](./src/features/p2p/signaling.ts) |
| **Global Link (`/`)** | Recursive file & folder staging, thumbnails, clipboard paste, JSZip bundling, real XHR upload telemetry, BLKD v1 sealing, pickup codes & local QR | [`GlobalWorkbench`](./src/features/vault/GlobalWorkbench.tsx), [`uploader.ts`](./src/features/vault/uploader.ts) |
| **Code Studio (`/code-snippets`)** | CodeMirror 6 workspace with 12 dynamically loaded grammars, adaptive zinc/emerald theme, wrap/counts/drafts, and one-click encrypted share links | [`CodeStudio`](./src/features/studio/CodeStudio.tsx), [`codemirror-theme.ts`](./src/lib/codemirror-theme.ts) |
| **Markdown Studio (`/txt-share`)** | Safe GFM Markdown Write / Split / Preview editor with word counts, reading time, local drafts, and encrypted drop export | [`MarkdownStudio`](./src/features/studio/MarkdownStudio.tsx) |
| **Decrypt Viewer (`/open`)** | Zero-knowledge `#k=` fragment & passphrase decryption, offline `.blinkdrop` file opening, passkey/invite gates, inline previews, ZIP extraction | [`DecryptViewer`](./src/features/vault/DecryptViewer.tsx) |
| **Security & Guides** | Cryptographic trust boundary matrix (`/security`), 13 static SSG device/alternative/use-case guides with live workbenches, `llms.txt` & `llms-full.txt` | [`SeoGuide`](./src/components/SeoGuide.tsx), [`seo-pages.ts`](./src/data/seo-pages.ts) |
| **PWA & Offline Shell** | Typed manifest, runtime monochrome PNG icons, production service worker (`/sw.js`), update toast, first-visit install prompt, OS share target intake, `/offline` shell | [`manifest.ts`](./src/app/manifest.ts), [`sw.js`](./public/sw.js) |

---

## System & Cryptographic Architecture

<p align="center">
  <img src="./public/architecture.png" alt="BlinkDrop system architecture spanning client browser plane, signaling and edge APIs, BLKD v1 34-byte header, and Supabase Postgres persistence" width="100%" />
</p>

When client-side encryption is enabled (`src/lib/crypto.ts`), filenames, MIME types, and payload bytes are sealed in a single authenticated binary envelope before upload:

- **Mode `0x01` (Key in `#k=` Fragment)**: Random 256-bit AES-GCM key appended to the URL fragment, which stays strictly inside the browser across HTTP 302 redirects.
- **Mode `0x02` (Passphrase)**: 256-bit key derived via `PBKDF2-SHA256` (`210,000` iterations, random 16-byte salt).
- **Server-gated modes** (optional WebAuthn passkeys & Resend email OTP invites) are explicitly labeled as *server-gated*, never zero-knowledge.

---

## Local Development & Production Deployment

### Prerequisites

- **Node.js** `20+` and `npm`
- **Zero-config local mode**: Runs end-to-end out of the box without PostgreSQL or Supabase (uses `.blinkdrop-data/` for drops/objects and `BroadcastChannel` for same-browser Nearby dev signaling)
- **Production (Vercel + Supabase)**: Run [`supabase/schema.sql`](./supabase/schema.sql) and [`supabase/cleanup.sql`](./supabase/cleanup.sql), then set `DATABASE_URL` (Supabase Session pooler, port `5432`), `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_STORAGE_BUCKET=files`, `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SHORT_URL_BASE`, `ROOM_HASH_SECRET`, and `ACCESS_TOKEN_SECRET` in Vercel Environment Variables.
  - On serverless deployments missing DB/Storage credentials, BlinkDrop fails closed with a clear `503` instead of attempting writes to `/var/task`.
  - Vercel Serverless Functions cap incoming request bodies at **4.5 MB** on `POST /api/drops`; use **Nearby P2P** for larger files.

### Commands

```bash
npm install
cp .env.example .env.local
npm run dev
```

### Verification Gates

```bash
npx next typegen
npm run typecheck
npm run lint
npx vitest run
npm run build
```

---

## Author

- **GitHub**: [@kishanbuild](https://github.com/kishanbuild/)
- **X**: [@kishanbuild](https://x.com/kishanbuild)

## License

MIT
