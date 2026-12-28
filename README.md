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

[Live Demo](https://blinkdrop.kishanbuild.com/) · [GitHub](https://github.com/kishanbuild/) · [X (@kishanbuild)](https://x.com/kishanbuild) · [Interactive Walkthrough](./public/blinkdrop-demo.gif)

</div>

<p align="center">
  <img src="./public/Preview.png" alt="BlinkDrop landing hero and encrypted drop workbench" width="100%" />
</p>

---

## Overview

**BlinkDrop** combines two complementary transfer planes inside one monochrome, keyboard-first workspace — **zero sign-up required**:

1. **Nearby (P2P)** — Direct browser-to-browser transfers over **WebRTC DataChannels (DTLS)** with Supabase Realtime signaling (and a BroadcastChannel fallback for local dev), 6-digit QR pairing, 64 KiB chunking with backpressure, file ACK/retry recovery, OPFS streaming writes, and honest `getStats()` transport badges.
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
| **Nearby P2P (`/nearby`)** | LAN & cross-network WebRTC DataChannel radar, 6-digit code / QR pairing, optional camera QR scan, trusted-device policy, direct text/clipboard send | [`NearbyCanvas`](./src/features/p2p/NearbyCanvas.tsx), [`useNearby`](./src/features/p2p/useNearby.ts), [`signaling.ts`](./src/features/p2p/signaling.ts) |
| **Global Link (`/`)** | Recursive file & folder staging, thumbnails, clipboard paste, JSZip bundling, real XHR upload telemetry, BLKD v1 sealing, pickup codes & local QR | [`GlobalWorkbench`](./src/features/vault/GlobalWorkbench.tsx), [`uploader.ts`](./src/features/vault/uploader.ts) |
| **Code Studio (`/code-snippets`)** | CodeMirror 6 workspace with 12 dynamically loaded grammars, adaptive zinc/emerald theme, wrap/counts/drafts, and one-click encrypted share links | [`CodeStudio`](./src/features/studio/CodeStudio.tsx), [`codemirror-theme.ts`](./src/lib/codemirror-theme.ts) |
| **Markdown Studio (`/txt-share`)** | Safe GFM Markdown Write / Split / Preview editor with word counts, reading time, local drafts, and encrypted drop export | [`MarkdownStudio`](./src/features/studio/MarkdownStudio.tsx) |
| **Decrypt Viewer (`/open`)** | Zero-knowledge `#k=` fragment & passphrase decryption, offline `.blinkdrop` file opening, passkey/invite gates, inline previews, ZIP extraction | [`DecryptViewer`](./src/features/vault/DecryptViewer.tsx) |
| **Security & Guides** | Cryptographic trust boundary matrix (`/security`), 13 static SSG device/alternative/use-case guides with live workbenches, `llms.txt` & `llms-full.txt` | [`SeoGuide`](./src/components/SeoGuide.tsx), [`seo-pages.ts`](./src/data/seo-pages.ts) |
| **PWA & Offline Shell** | Typed manifest, runtime monochrome PNG icons, production service worker (`/sw.js`), update toast, OS share target intake, `/offline` shell | [`manifest.ts`](./src/app/manifest.ts), [`sw.js`](./public/sw.js) |

---

## Encryption Envelope (`BLKD v1`)

<p align="center">
  <img src="./public/architecture.png" alt="BlinkDrop BLKD v1 34-byte header and access mode trust matrix" width="100%" />
</p>

When client-side encryption is enabled (`src/lib/crypto.ts`), filenames, MIME types, and payload bytes are sealed in a single authenticated binary envelope before upload:

```text
+--------+---------+------+------------+-----------+-----------------------------------------------+
| "BLKD" | Version | Mode | 16B Salt   | 12B IV    | AES-256-GCM Ciphertext + 16B Auth Tag         |
|  4 B   |  0x01   | 1/2  | (Mode 2)   | (CSPRNG)  | (encrypted filename, MIME type & file bytes)  |
+--------+---------+------+------------+-----------+-----------------------------------------------+
```

- **Mode `0x01` (Key in `#k=` Fragment)**: Random 256-bit AES-GCM key appended to the URL fragment, which stays strictly inside the browser.
- **Mode `0x02` (Passphrase)**: 256-bit key derived via `PBKDF2-SHA256` (`210,000` iterations, random 16-byte salt).
- **Server-gated modes** (optional WebAuthn passkeys & Resend email OTP invites) are explicitly labeled as *server-gated*, never zero-knowledge.

---

## Local Development

### Prerequisites

- **Node.js** `20+` and `npm`
- **Zero-config local mode**: Runs end-to-end out of the box without PostgreSQL or Supabase (uses `.blinkdrop-data/` for drops/objects and `BroadcastChannel` for same-browser Nearby dev signaling)
- **Production mode (optional)**: **Supabase** (Storage + Realtime) & **PostgreSQL** (`DATABASE_URL`)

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

Run `supabase/schema.sql` and `supabase/cleanup.sql` in your Supabase SQL Editor when enabling cloud Storage and cross-device Realtime. See `.env.example` for all required and optional environment variables.

---

## Author

- **GitHub**: [@kishanbuild](https://github.com/kishanbuild/)
- **X**: [@kishanbuild](https://x.com/kishanbuild)

## License

MIT
