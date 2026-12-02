<div align="center">

<img src="./public/Logo.png" alt="BlinkDrop" width="220" />

### Encrypted File, Code Snippet & Markdown Sharing — Zero Sign-Up

[![Next.js 15](https://img.shields.io/badge/Next.js-15-000000?style=flat-square&logo=nextdotjs)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Web Crypto AES-256-GCM](https://img.shields.io/badge/Encryption-AES--256--GCM-10B981?style=flat-square)](https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto)
[![Supabase](https://img.shields.io/badge/Supabase-Storage_%26_Postgres-3ECF8E?style=flat-square&logo=supabase&logoColor=white)](https://supabase.com/)

[Live Demo (`blinkdrop.vercel.app`)](https://blinkdrop.vercel.app/) · [Source Code](https://github.com/thekishandev/BlinkDrop) · [Walkthrough Video (`.webm`)](./public/blinkdrop-demo.webm)

</div>

---

![BlinkDrop Preview](./public/Preview.png)

## Overview

**BlinkDrop** is a zero-signup file, code snippet, and Markdown note sharing web application built with **Next.js 15 App Router**, **Web Crypto AES-256-GCM**, **CodeMirror 6**, and **Supabase**. Payloads and filenames can be sealed inside an encrypted binary envelope right inside the browser before leaving the device, then shared via validated short links or locally rendered QR codes.

### Interactive Walkthrough

<div align="center">
  <img src="./public/blinkdrop-demo.gif" alt="BlinkDrop Interactive Walkthrough" width="840" />
</div>

> Full-resolution recording: [`public/blinkdrop-demo.webm`](./public/blinkdrop-demo.webm)

---

## Core Capabilities

| Surface / Module | Capabilities | Implementation |
| --- | --- | --- |
| **File & ZIP Drop (`/`)** | Single-file drops or automatic multi-file ZIP bundling (up to 50 MB), optional E2E encryption, `KB`/`MB` formatting | [`FileUpload`](./src/components/ui/file-upload.tsx), [`uploadAndShare`](./src/lib/share.ts), `JSZip` |
| **Code Snippets (`/code-snippets`)** | Syntax-highlighted CodeMirror 6 editor for TypeScript, JavaScript, Python, Java, C++, Rust, Go, and PHP | [`CodeEditor`](./src/components/CodeEditor.tsx) |
| **Markdown Notepad (`/txt-share`)** | Live Markdown editor with custom filename control and one-click encrypted share links | [`TxtSharePage`](./src/app/txt-share/page.tsx) |
| **Decrypt Viewer (`/open`)** | Zero-knowledge browser decryption, source-host allowlist validation, inline preview (text/code/images), and safe download | [`OpenEncryptedPage`](./src/app/open/page.tsx) |
| **Offline QR Codes** | Generates crisp dark-mode SVG QR codes and downloadable PNG files locally with zero third-party URL leakage | [`QrCodeCard`](./src/components/QrCodeCard.tsx) |
| **Short URL Redirector** | CSPRNG base62 slugs (`POST /api/short-url`, `GET /[slug]`) preserving client `#k=` URL fragments across `302` redirects | [`url-security.ts`](./src/lib/url-security.ts) |

![BlinkDrop Modes Showcase](./public/StudioModes.png)

---

## Architecture & Security Model

![BlinkDrop System Architecture](./public/architecture.png)

### Client-Side Encryption Envelope (`src/lib/crypto.ts`)

When **AES-256-GCM E2E Encrypted** mode is active, BlinkDrop seals `[uint32BE metaLen][UTF-8 JSON { name, type }][payload bytes]` inside an authenticated ciphertext before uploading a `.blinkdrop` blob:

```text
+--------+---------+------+------------+-----------+-----------------------------------------------+
| "BLKD" | Version | Mode | 16B Salt   | 12B IV    | AES-256-GCM Ciphertext + 16B Auth Tag         |
|  4 B   |  0x01   | 1/2  | (Mode 2)   | (CSPRNG)  | (encrypted filename, MIME type & file bytes)  |
+--------+---------+------+------------+-----------+-----------------------------------------------+
```

- **Key-in-Fragment (`Mode 0x01`)**: Generates a 256-bit random AES-GCM key placed in `#k=<base64url>`. URL fragments stay strictly in the browser and are never sent in HTTP requests or redirect lookups.
- **Passphrase (`Mode 0x02`)**: Derives a 256-bit AES-GCM key from a user-supplied passphrase via `PBKDF2-SHA256` (`210,000` iterations, random 16-byte salt).

### Security Hardening Highlights

1. **Zero Open-Redirect / `javascript:` URI Vector**: `validateShareTargetUrl()` permits only HTTPS destinations (or HTTP localhost during local dev) targeting the configured Supabase Storage object path or same-origin `/open` viewer (plus optional `ALLOWED_REDIRECT_HOSTS`). Both creation (`POST /api/short-url`) and resolution (`GET /[slug]`) re-validate the target URL.
2. **Slug & Filename Hygiene**: `generateShortId()` uses rejection-sampled `crypto.getRandomValues` base62 slugs; `isValidShortSlug()` rejects reserved routes (`/api`, `/open`, `/txt-share`, `/code-snippets`); `sanitizeStorageFilename()` strips path traversal segments and handles extensionless files safely.
3. **Abuse Mitigation & Security Headers**: Sliding-window per-IP rate limiting (30 req/min) on `POST /api/short-url`, `Cache-Control: no-store` on `/open` and redirect responses, plus `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy`, and `Permissions-Policy`.
4. **Offline Local QR Codes**: Replaced external `api.qrserver.com` lookups with local SVG + PNG generation via `qrcode`.

---

## Project Structure

```text
BlinkDrop/
├── middleware.ts                    # Sets no-store cache headers on /open
├── next.config.ts                   # Image remote patterns & HTTP security headers
├── supabase/
│   └── schema.sql                   # short_urls table, regex checks, RLS & files bucket setup
├── tests/
│   └── blinkdrop.test.ts            # Unit tests for URL security, rate limiter & AES-GCM E2EE
├── src/
│   ├── app/
│   │   ├── [slug]/route.ts          # Validated 302 short-link redirect handler
│   │   ├── api/short-url/route.ts   # Rate-limited short-link creation API
│   │   ├── code-snippets/page.tsx   # Multi-language CodeMirror snippet surface
│   │   ├── open/page.tsx            # Zero-knowledge client decrypt & preview viewer
│   │   ├── txt-share/page.tsx       # Markdown notepad surface
│   │   └── page.tsx                 # File & multi-file ZIP drop homepage
│   ├── components/
│   │   ├── AppHeader.tsx            # Shared navbar with live GitHub stars & mode pill
│   │   ├── CodeEditor.tsx           # 8-language CodeMirror 6 workspace
│   │   ├── Dock.tsx                 # Floating route dock
│   │   ├── QrCodeCard.tsx           # Browser-local SVG & downloadable PNG QR generator
│   │   ├── ShareResultModal.tsx     # Unified share link, encryption badge & QR modal
│   │   └── ui/file-upload.tsx       # Drag/drop uploader, JSZip packager & encryption controls
│   └── lib/
│       ├── client.ts                # Lazy non-crashing Supabase browser client
│       ├── supabase-server.ts       # Server-side Supabase client helper for route handlers
│       ├── crypto.ts                # Web Crypto AES-256-GCM envelope & PBKDF2 derivation
│       ├── share.ts                 # Shared upload -> encrypt -> shorten orchestration pipeline
│       ├── actionShortUrl.ts        # Fetch wrapper for /api/short-url
│       └── url-security.ts          # Origin allowlist, SSRF/IP checks, slug & filename guards
└── public/                          # Logo, icons, architecture diagram, previews & demo media
```

---

## Local Setup & Supabase Provisioning

### 1. Prerequisites

- **Node.js** `20+` and `npm`
- A **Supabase** project (free tier works cleanly)

### 2. Provision Database & Storage Bucket

Run [`supabase/schema.sql`](./supabase/schema.sql) inside your Supabase **SQL Editor** to create:
- `public.short_urls` table with regex check constraints (`short_id ~ '^[A-Za-z0-9_-]{4,16}$'`, `original_url ~ '^https?://'`) and RLS policies
- Public `files` Storage bucket (50 MB object size limit) with scoped anonymous upload policy under `public/`

### 3. Configure Environment Variables

```bash
cp .env.example .env.local
```

```env
NEXT_PUBLIC_SUPABASE_URL="https://your-project-ref.supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="your-supabase-anon-key"
SUPABASE_SERVICE_ROLE_KEY="" # Optional server key for strict RLS insert setups
NEXT_PUBLIC_SITE_URL="http://localhost:3000"
NEXT_PUBLIC_SHORT_URL_BASE="http://localhost:3000"
ALLOWED_REDIRECT_HOSTS="" # Optional comma-separated extra redirect hostnames
```

### 4. Install & Run

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## API Reference

| Method & Route | Request | Response | Security Controls |
| --- | --- | --- | --- |
| `POST /api/short-url` | `{ "publicUrl": "https://..." }` | `200 { "shortUrl": "https://.../<slug>" }` | 30 req/min/IP limit, host allowlist, 3x collision retry, scheme & SSRF guards |
| `GET /[slug]` | Path parameter `slug` | `302 Location` (preserves `#k=` fragment) | Slug regex + reserved route check, re-validates destination before redirect |

---

## Verification

Verified locally after final source edits:

```bash
npm test         # 8/8 unit tests passed (url-security, rate limiter, AES-256-GCM key & PBKDF2)
npm run typecheck # tsc --noEmit exited 0
npm run lint     # next lint --max-warnings 0 exited 0 (zero warnings or errors)
npm run build    # Next.js 15 production build succeeded (8/8 routes compiled)
```

---

<div align="center">
  Built by <a href="https://github.com/thekishandev">Kishan Patel</a> · <a href="https://x.com/thekishandev">@thekishandev</a> · MIT License
</div>
