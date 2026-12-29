<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./public/logo-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="./public/logo-light.svg" />
  <img src="./public/logo-dark.svg" alt="BlinkDrop" width="220" />
</picture>

### Direct WebRTC P2P & Zero-Signup Encrypted File Sharing

[![Next.js 16.4](https://img.shields.io/badge/Next.js-16.4-000000?style=flat-square&logo=nextdotjs)](https://nextjs.org/)
[![React 19.2](https://img.shields.io/badge/React-19.2-149ECA?style=flat-square&logo=react&logoColor=white)](https://react.dev/)
[![TypeScript 5.9](https://img.shields.io/badge/TypeScript-5.9-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![WebRTC DTLS](https://img.shields.io/badge/P2P-WebRTC_DTLS-10B981?style=flat-square)](https://webrtc.org/)
[![AES-256-GCM BLKD v1](https://img.shields.io/badge/Crypto-BLKD_v1_AES--256--GCM-10B981?style=flat-square)](https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto)
[![Vitest](https://img.shields.io/badge/Tests-13_unit_specs-10B981?style=flat-square&logo=vitest)](./tests/blinkdrop.test.ts)

[Live Demo](https://blinkdrop.vercel.app/) · [Architecture](#system--cryptographic-architecture) · [API Reference](#api--route-contracts) · [Security Model](#security-model--trust-boundaries) · [Walkthrough](./public/blinkdrop-demo.gif)

</div>

<p align="center">
  <img src="./public/Preview.png" alt="BlinkDrop landing hero and encrypted drop workbench" width="100%" />
</p>

---

## Executive Summary

**BlinkDrop** splits cross-device file sharing into **two deliberately distinct transfer planes** inside one monochrome, keyboard-first PWA — with **zero sign-up required**:

1. **Nearby P2P (`/nearby`)** — Direct browser-to-browser transfers over pairwise **WebRTC DataChannels (DTLS)** with **Supabase Realtime** presence/broadcast signaling (plus a `BroadcastChannel` local dev fallback), full-IPv4 / IPv6 `/64` room hashing, auto-joined 6-digit QR pairing, universal `BarcodeDetector` + lazy `jsQR` scanning, 64 KiB chunking with backpressure, file ACK/retry recovery, OPFS streaming writes above 100 MB, and client-side `getStats()` route verification.
2. **Global Link Vault (`/`)** — Asynchronous encrypted drops up to **50 MiB** (4.5 MB cap on Vercel Serverless Functions) sealed in-browser via a fixed **34-byte BLKD v1 AES-256-GCM** binary envelope, lossless JSZip folder bundling, expiring short links (`1h / 24h / 7d / 30d`), atomic burn-after-view, 6-digit pickup codes, creator revoke tokens, local offline QR codes, and optional explicitly labeled *server-gated* **WebAuthn passkey** / **Resend email OTP** modes.

---

## Problem & Design Constraints

- **Eliminate account friction without leaking plaintext**: Most file-transfer tools either require logins or upload raw filenames/bytes to server-managed buckets. BlinkDrop keeps zero-knowledge decryption keys inside URL fragments (`#k=`) or client-side `PBKDF2-SHA256` derivation so neither the filename nor payload bytes are readable by the server in E2EE modes.
- **Solve cross-device discovery with IPv6 privacy addresses**: Phones and laptops on the same Wi-Fi often present different temporary IPv6 interface identifiers. Hashing expanded IPv6 `/64` prefixes (and full IPv4 after stripping `::ffff:`) lands both devices in the same `lan_<24hex>` signaling room without exposing raw client IPs.
- **Make P2P reliable across real browsers**: Safari and Firefox lack native `BarcodeDetector`, and NAT traversal silently stalls without candidate queueing or backpressure. BlinkDrop layers lazy `jsQR` canvas scanning, ICE queueing until `remoteDescription`, `bufferedAmountLowThreshold` flow control, and per-file ACK/retry recovery.
- **Fail closed on serverless infrastructure**: Writing to ephemeral `/var/task` storage silently loses drops. Serverless deployments without DB/Storage credentials return explicit `503` responses on drop creation and health checks rather than faking persistence.

---

## Walkthrough & Core Surfaces

<p align="center">
  <img src="./public/blinkdrop-demo.gif" alt="BlinkDrop product walkthrough animation" width="100%" />
</p>

<p align="center">
  <img src="./public/StudioModes.png" alt="BlinkDrop Nearby P2P, Code Studio, Markdown Studio, and Feature Bento" width="100%" />
</p>

| Surface | Route | Capabilities | Primary Modules |
| --- | --- | --- | --- |
| **Global Link Vault** | `/` | Recursive file & folder staging (up to 200 files), JSZip `DEFLATE` level 6 bundling, clipboard paste, XHR upload progress, BLKD v1 sealing, TTL (`1h/24h/7d/30d`), burn-1×, pickup codes, local QR | `src/features/vault/GlobalWorkbench.tsx`, `src/features/vault/uploader.ts` |
| **Nearby P2P Radar** | `/nearby` | Pairwise 1:1 WebRTC DataChannels, `lan_<24hex>` rooms, auto-joined 6-digit QR rooms, `BarcodeDetector` + lazy `jsQR` scanner, direct text/clipboard send, live `TransferSessionModal` countdowns/ETA, `beforeunload` guard | `src/features/p2p/NearbyCanvas.tsx`, `PairModal.tsx`, `TransferSessionModal.tsx`, `useNearby.ts`, `signaling.ts` |
| **Code Studio** | `/code-snippets` | CodeMirror 6 with **12 lazy grammars** (TS, JS, Python, Java, C++, Rust, Go, PHP, JSON, SQL, YAML, Bash), drafts, word wrap, line/byte counts, `⌘/Ctrl+Enter` share | `src/features/studio/CodeStudio.tsx`, `src/lib/codemirror-theme.ts` |
| **Markdown Studio** | `/txt-share` | Safe GFM Write / Split / Preview (`react-markdown` + `remark-gfm`, no `rehype-raw`), word count, read time, local draft persistence | `src/features/studio/MarkdownStudio.tsx` |
| **Decrypt Viewer** | `/open` | `#k=` fragment & PBKDF2 decryption, offline `.blinkdrop` drop-in opening, 6-digit pickup codes, passkey/OTP gates, inline image/video/audio/PDF/MD/code previews, lazy JSZip explorer | `src/features/vault/DecryptViewer.tsx` |
| **Security & SEO Guides** | `/security`, `/transfer/*`, `/alternatives/*`, `/use-cases/*` | Threat-boundary matrix, 13 static SSG guides (4 transfer, 6 alternatives, 3 use cases), `llms.txt` & `llms-full.txt` | `src/data/seo-pages.ts`, `src/components/SeoGuide.tsx` |
| **PWA & Share Target** | `/offline`, `/share-target-ui`, `/sw.js` | `blinkdrop-v1.1.0` SW precaching `/offline` & `/open`, CacheFirst assets (cap 60), NetworkFirst nav (3.5s, cap 25, skips `/open`), POST `/share-target` handoff, runtime PNG icons | `src/app/manifest.ts`, `public/sw.js`, `src/app/share-target/route.ts` |

---

## System & Cryptographic Architecture

<p align="center">
  <img src="./public/architecture.png" alt="BlinkDrop system architecture spanning client browser plane, signaling and Node.js APIs, BLKD v1 34-byte header, and Supabase Postgres persistence" width="100%" />
</p>

```mermaid
flowchart TB
  subgraph Client["01 · Client Browser Plane (Trusted Endpoint)"]
    WB["Global Link Vault (/)\nBLKD v1 AES-256-GCM · JSZip · QR"]
    P2P["Nearby P2P (/nearby)\nPairwise DTLS · 64 KiB · OPFS >100 MB · getStats()"]
    ST["Studios (/code-snippets · /txt-share) & /open"]
    SW["PWA SW (blinkdrop-v1.1.0) · ⌘K Palette"]
  end

  subgraph Control["02 · Signaling & Node.js API Control Plane"]
    RT["Supabase Realtime (blinkdrop:room)\nbroadcast self:false · presence · dev BroadcastChannel"]
    API["Next.js 16.4 Node Routes\n/api/drops · /api/short-url · /api/pickup · /api/network-room · /api/ice"]
    GATE["Server-Gated Access (/api/access/*)\nWebAuthn Passkeys · Resend Email OTP"]
    SLUG["GET /[slug] · 302 preserving #k=\n410 + noindex on expired/burned/revoked"]
  end

  subgraph Storage["03 · Persistence & Private Storage"]
    PG["PostgreSQL + Drizzle ORM (RLS enabled)\nshort_urls · drop_passkeys · access_challenges"]
    OBJ["Supabase Private Bucket: files (public=false)\nEncrypted: public/<16>.blinkdrop · Unenc: <name>-<7>-date.ext"]
    LOCAL["Local Dev Fallback (.blinkdrop-data/)\nNo passkey/OTP fallback"]
  end

  WB -->|"E2EE: BLKD ciphertext only (#k= local)\nServer-gated/public: raw bytes"| API
  P2P <-->|"WSS SDP / ICE / Presence only"| RT
  P2P <-->|"Direct DTLS DataChannel (STUN/TURN)"| P2P
  ST -->|"Decrypt #k= / PBKDF2 / offline"| WB
  API --> PG
  API --> OBJ
  API -.->|"Non-serverless dev"| LOCAL
  GATE --> PG
  SLUG --> PG
```

### BLKD v1 Authenticated Binary Envelope (`src/lib/crypto.ts`)

Every E2EE upload seals metadata **and** payload bytes before transmission inside a fixed **34-byte header** followed by AES-256-GCM ciphertext and its 16-byte authentication tag:

```text
Offset:  0..3      4        5          6..21               22..33       34..N
Field:  ["BLKD"] [0x01] [0x01|0x02]  [16 B Salt Slot]    [12 B IV]   [AES-256-GCM Ciphertext + 16 B Tag]
Bytes:    4 B      1 B      1 B          16 B               12 B        uint32BE(metaLen) || JSON{name,type} || bytes
```

- **Mode `0x01` (`e2ee_fragment`)**: Random 256-bit key base64url-encoded into `#k=<key>` (never sent over HTTP or `302` redirects). The 16-byte salt slot is **present and zero-filled** to keep header parsing fixed at `HEADER_LENGTH = 34`.
- **Mode `0x02` (`e2ee_passphrase`)**: 256-bit non-extractable key derived locally via `PBKDF2-SHA256` (`210,000` rounds, CSPRNG 16-byte salt). Supports 6-digit pickup codes.
- **Server-gated modes (`passkey`, `invite_only`) & `public`**: Explicitly disable BLKD encryption (`encrypted: false`) and label files as *server-gated*, never zero-knowledge.

---

## API & Route Contracts

All DB/Vault/Access endpoints run on the **Node.js runtime** (`runtime = "nodejs"`), not Edge. Rate limiters use an in-memory per-IP sliding window (`createRateLimiter`).

| Endpoint | Method | Rate Limit | Validation / Cap | Status Codes | Notable Headers / Behavior |
| --- | --- | --- | --- | --- | --- |
| `/[slug]` | `GET` | — | `^[A-Za-z0-9_-]{4,16}$` + `RESERVED_SLUGS` | `302`, `403`, `404`, `410` | `Cache-Control: no-store`, `X-Robots-Tag: noindex, nofollow`; `302` preserves `#k=` |
| `/api/drops` | `POST` | `12 / 60s` | `0 < size <= 50 MiB + 1 KiB` (`4.5 MB` Vercel cap) | `201`, `400`, `403`, `413`, `429`, `500`, `503` | `Retry-After` on 429; fail-closed `503` when serverless lacks DB/Storage |
| `/api/drops/[id]` | `GET` | — | Slug check | `200`, `404` | `no-store`, `X-Robots-Tag: noindex` |
| `/api/drops/[id]/content` | `GET` | — | Atomic `claimDrop()` + access cookie | `200`, `302`, `403`, `404`, `410`, `503` | 60s signed URL (`?mode=url` JSON or `302`); local bytes set `nosniff` + attachment |
| `/api/drops/[id]/revoke` | `POST` | `10 / 60s` | `{ deleteToken }`, SHA-256 + `timingSafeEqual` | `200`, `400`, `403`, `404`, `429` | Marks `revokedAt` and deletes object; `Retry-After` on 429 |
| `/api/short-url` | `POST` | `30 / 60s` | `{ publicUrl }`, `validateShareTargetUrl`, 3 slug retries | `200`, `400`, `429`, `500` | `Retry-After` on 429 |
| `/api/pickup` | `POST` | `12 / 60s` | `^\d{6}$`; rejects `e2ee_fragment` | `200`, `400`, `404`, `429` | `Cache-Control: no-store` |
| `/api/network-room` | `GET` | `20 / 60s` | Full IPv4 (strip `::ffff:`) / IPv6 `/64` + salted SHA-256 | `200`, `429` | Returns `lan_<24hex>`; `private, no-store` |
| `/api/ice` | `GET` | — | Google + Cloudflare STUN + optional TURN env | `200` | `private, no-store` |
| `/api/config` | `GET` | — | Non-secret readiness flags | `200` | `no-store` |
| `/api/health` | `GET` | — | DB `SELECT 1` or serverless fail-closed check | `200`, `500`, `503` | Redacts `postgres(ql)://` DSN in hint (140 char cap) |
| `/api/access/passkey/register-options` | `POST` | `8 / 60s` | Requires WebAuthn env vars | `200`, `429`, `503` | Sets `blinkdrop_webauthn_register` (`httpOnly`, `Strict`, `300s`) |
| `/api/access/[id]/passkey/options` | `POST` | `10 / 60s` | Queries `drop_passkeys` | `200`, `404`, `410`, `429` | Sets `blinkdrop_webauthn_${id}` (`300s`) |
| `/api/access/[id]/passkey/verify` | `POST` | `10 / 60s` | Verifies HMAC ticket + assertion, bumps `counter` | `200`, `400`, `403`, `404`, `429` | Sets `blinkdrop_access_${id}` (`300s`, scoped to `/content`) |
| `/api/access/[id]/invite/request` | `POST` | `5 / 60s` | Requires Resend env vars; 6-digit OTP (10m TTL) | `200`, `400`, `404`, `429`, `502`, `503` | Stores SHA-256 of `${id}:${email}:${code}` |
| `/api/access/[id]/invite/verify` | `POST` | `8 / 60s` | `timingSafeEqual`, marks `consumed: true` | `200`, `400`, `403`, `404`, `429` | Sets `blinkdrop_access_${id}` (`300s`) |

---

## Performance, Protocol & Quotas Table

| Parameter | Value | Source |
| --- | --- | --- |
| P2P DataChannel chunk size | `64 KiB` (`ordered: true`, `arraybuffer`) | `src/features/p2p/useNearby.ts` |
| P2P backpressure thresholds | Low `256 KiB` / Pause `1 MiB` (8s timeout) | `src/features/p2p/useNearby.ts` |
| P2P ACK / retry / session timeouts | `12s` ACK, `3` retries, `60s` accept, `20s` connect | `src/features/p2p/useNearby.ts` |
| OPFS disk-streaming activation | Files `> 100 MiB` (toast warning `> 500 MB` batch) | `src/features/p2p/useNearby.ts` |
| QR scanner frame throttle | `110 ms`, max `640 px` camera / `1024 px` image (`jsQR`) | `src/features/p2p/PairModal.tsx` |
| Vault max payload & queue | `50 MiB` app cap (`4.5 MB` Vercel req cap), `200` files | `GlobalWorkbench.tsx`, `drops/route.ts` |
| Signed URL / access cookie / OTP TTL | `60s` signed URL · `300s` cookies · `600s` OTP | `storage.ts`, `api/access/*` |
| Atomic burn-limit claim | Single SQL `UPDATE ... WHERE open_count < max_opens` | `src/features/vault/drop-store.ts` |
| Expired-object grace window | `1 hour` (`blinkdrop_expired_objects()` RPC) | `supabase/cleanup.sql` |

---

## Security Model & Trust Boundaries

- **Applied HTTP Headers (`next.config.ts`)**: `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(self), microphone=(), geolocation=()`, `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`, `poweredByHeader: false`. `/sw.js` adds `default-src 'self'; script-src 'self'`; `/open` sets `Cache-Control: no-store`.
- **Target URL / Redirect Hardening**: `validateShareTargetUrl()` + `isPrivateOrReservedHost()` block `javascript:`, `data:`, embedded credentials, loopback, RFC1918, and link-local literals on `302` redirect targets (note: the server does not fetch target URLs or perform DNS resolution).
- **Constant-Time Verification**: `crypto.timingSafeEqual` verifies SHA-256 revoke tokens, email OTPs, and HMAC challenge tickets.
- **Database Isolation**: Supabase Postgres enables RLS on `short_urls`, `drop_passkeys`, `drop_invites`, and `access_challenges`. Storage bucket `files` is `public = false` and served only via 60s signed URLs.

---

## Key Architectural Decisions & Trade-offs

| Decision | Chosen Approach | Trade-off / Alternative Rejected |
| --- | --- | --- |
| **Dual transfer planes** | Pairwise WebRTC DTLS (`/nearby`) + BLKD v1 Vault (`/`) | Avoids relaying large files through serverless memory while keeping async links possible |
| **Custom BLKD v1 header** | Fixed 34-byte header wrapping `[metaLen][JSON][payload]` | Conceals original filenames/MIME inside ciphertext; keeps Mode `0x01` & `0x02` offsets uniform |
| **Node.js runtime routes** | Explicit `runtime = "nodejs"` | Enables `pg.Pool`, `node:crypto` (`timingSafeEqual`), and Drizzle without Edge adapter limits |
| **Signaling transport** | Supabase Realtime (`broadcast self:false`) + `BroadcastChannel` fallback | Zero dedicated WebSocket server to operate; adds Supabase dependency for cross-device pairing |
| **QR decoder** | Native `BarcodeDetector` → lazy `jsQR` | Works on iOS Safari & Firefox with zero initial bundle bloat on Chromium |
| **Rate limiter** | In-memory per-IP sliding window | Zero Redis cost for demos; not shared across distributed serverless isolates |

---

## Environment Variables

Copy [`.env.example`](./.env.example) to `.env.local`. **Local dev runs out of the box** without DB/Supabase keys (stores drops in `.blinkdrop-data/` and signals same-browser tabs via `BroadcastChannel`).

| Variable | Required in Prod | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | Yes | PostgreSQL DSN (Supabase Session pooler port `5432`) |
| `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | Supabase Realtime signaling channel & client init |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes | Private bucket signed URLs & server-side drop CRUD |
| `SUPABASE_STORAGE_BUCKET` | Optional (`files`) | Private Supabase Storage bucket name |
| `NEXT_PUBLIC_SITE_URL` / `NEXT_PUBLIC_SHORT_URL_BASE` | Recommended | Canonical URL & short-link origin (`src/lib/site.ts` defaults to `blinkdrop.kishanbuild.com`) |
| `ROOM_HASH_SECRET` / `ACCESS_TOKEN_SECRET` | Yes | HMAC/hash secrets for `lan_<24hex>` rooms & access cookies |
| `ALLOWED_REDIRECT_HOSTS` | Optional | Extra allowlisted hostnames for `validateShareTargetUrl()` |
| `NEXT_PUBLIC_TURN_URLS`, `TURN_USERNAME`, `TURN_CREDENTIAL` | Optional | TURN relay config for strict corporate NAT traversal |
| `NEXT_PUBLIC_ENABLE_WEBAUTHN_GATING`, `WEBAUTHN_RP_ID`, `WEBAUTHN_RP_NAME`, `WEBAUTHN_ORIGIN` | Optional | Enables server-gated WebAuthn passkeys |
| `NEXT_PUBLIC_ENABLE_EMAIL_INVITES`, `RESEND_API_KEY`, `INVITE_FROM_EMAIL` | Optional | Enables server-gated Resend email OTP invites |

---

## Local Development, Testing & Verification

```bash
npm install
cp .env.example .env.local
npm run dev
```

For production (Vercel + Supabase), run [`supabase/schema.sql`](./supabase/schema.sql) and [`supabase/cleanup.sql`](./supabase/cleanup.sql), configure the environment variables above, and deploy.

### Verification Gates

```bash
npx next typegen
npm run typecheck
npm run lint
npx vitest run        # 13 unit tests in tests/blinkdrop.test.ts (no npm "test" script yet)
npm run build
```

**Test scope note**: All 13 Vitest specs run in Node covering slugs, IP/URL validation, filename sanitization, rate limiting, BLKD v1 `#k=` & PBKDF2 round-trips, encrypted object paths, expiry/burn/revocation, pickup codes, IPv6 `/64` room hashing, and Supabase `/storage/v1` signed URL normalization. No automated WebRTC E2E or live API integration tests are included.

---

## Known Limitations & Production Roadmap

Being transparent about what still needs hardening before large-scale multi-tenant production:

1. **Vercel 4.5 MB body cap**: `POST /api/drops` enforces 50 MiB in code, but Vercel Serverless Functions cap incoming bodies at **4.5 MB**; larger encrypted vaults require direct-to-Storage presigned uploads (use Nearby P2P today for large files).
2. **Short-URL & upload edge cases**: `POST /api/drops` validates `allowedEmails` *after* `putObject()` (can leave an orphan blob on invalid `invite_only`); `POST /api/short-url` returns `500` rather than `503` if serverless lacks storage; `GET /api/drops/[id]/content` omits `X-Robots-Tag: noindex` on `410`/`404` responses.
3. **RLS column exposure**: `short_urls` permits `anon`/`authenticated` `SELECT` on public/E2EE rows — querying Supabase REST directly can expose `delete_token_hash`, `pickup_code`, and `storage_path`. Move reads exclusively behind server routes or a restricted view.
4. **Access-control hardening**: `/api/access/[id]/invite/request` returns `400` vs `200` for non-allowlisted emails (email enumeration risk); `tickets.ts` and `network-room/route.ts` keep local dev fallback strings when secrets are unset; `passkey/register-options` tickets are stateless (not single-use in DB).
5. **Cleanup automation**: `supabase/cleanup.sql` defines `blinkdrop_expired_objects()` with `pg_cron` commented out; a service-role Edge Function is still needed to actually delete expired Storage blobs and DB rows.
6. **CSP & distributed rate limits**: App pages (`/:path*`) do not yet ship a `Content-Security-Policy` header (only `/sw.js` does), and `createRateLimiter` is in-memory per isolate.
7. **Minor drift**: `supabase/schema.sql` contains an unused `drop_invites` table; `RESERVED_SLUGS` should include `share-target-ui`, `icons`, `llms.txt`, and `llms-full.txt`; `package.json` still carries the template name `nextjs-postgresql-template`; IPv4 room hashing uses full IPv4 (no subnet mask).

---

## Author & License

Built by **Kishan Patel** · [GitHub (@kishanbuild)](https://github.com/kishanbuild/) · [X (@kishanbuild)](https://x.com/kishanbuild) · MIT License
