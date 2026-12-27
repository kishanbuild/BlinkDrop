# BlinkDrop Rebuild — Completion Report

## Delivered against REBUILD_AUDIT.md

- **Nearby (P2P):** Real Supabase Realtime/BroadcastChannel signaling adapters, salted network rooms, six-digit QR pairing, optional BarcodeDetector camera scanning, accept/decline and trusted-device policy, WebRTC SDP/ICE negotiation, DTLS DataChannels, file/folder/text manifests, 64 KiB `File.slice()` reads, backpressure, file ACK/retry with duplicate suppression, OPFS receive writes, Blob fallback, actual `getStats()` route badges and measured byte telemetry. No simulated peers or speeds. Missing Supabase produces an explicit same-browser development state.
- **Global Link:** Recursive file/folder staging, thumbnails, clipboard offers, lossless JSZip bundling, 50 MB preflight and working Nearby handoff, BLKD v1 AES-256-GCM fragment/passphrase sealing, opaque encrypted object keys, real XHR upload progress, short links, local QR/PNG, 1h/24h/7d/30d expiry, burn-after-view, pickup codes, native share, persistent history and verified creator revoke.
- **Studio:** RSC route shells; CodeMirror 6 with twelve dynamically loaded grammars, custom zinc theme, wrap/counts/drafts/keyboard sharing; safe GFM Markdown Write/Split/Preview, counts/reading time/drafts; decrypt viewer with local offline files, passphrase shake, remote fragments, passkey/invite gates, GFM/code/media/PDF previews and ZIP extraction/Save All.
- **Server-gated access:** Real SimpleWebAuthn creator registration and recipient assertion verification, RP/origin/challenge checks, credential counter updates, allowlisted Resend email OTP with hashed single-use challenges, HttpOnly HMAC authorization cookies, and short-lived signed Supabase Storage URLs. These modes are labeled server gated, not zero knowledge. Missing provider/flag configuration returns 503 and disables creation controls.
- **PWA:** Typed manifest, runtime-generated monochrome PNG favicon/apple/192/512/maskable assets, shortcuts, production service worker, offline shell, update toast, local Cache-storage OS share target, standalone/install/iOS flows, safe-area mobile navigation and velocity-dismissible sheets.
- **Design/motion:** Zinc dark/light token ladders, Geist variables, dot matrix/noise, concentric surfaces, Lucide-only icons, bespoke mark/radar/device/envelope/QR/four bento illustrations, scroll-linked workbench and structural scene, layoutId controls, copy/check morphs, path draws, passphrase detent shake, responsive drawer/sheet, reduced-motion behavior and keyboard/focus states.
- **SEO/AEO:** Unique metadata/canonicals, 13 authored SSG guides with live workbenches and visible FAQs/comparisons, security trust matrix, dynamic OG/Twitter images, SoftwareApplication/WebSite/Organization/HowTo/FAQPage/Breadcrumb/speakable JSON-LD, AI-aware robots, sitemap, `llms.txt`, and full technical `llms-full.txt`.

## Verification outcomes

| Gate | Result |
|---|---|
| `npx next typegen` | Pass |
| `npm exec tsc -- --noEmit --pretty false` | Pass, 0 errors |
| `npm run lint` | Pass, 0 errors and 0 warnings |
| `npx vitest run` | **12/12 pass**: original eight + opaque filename, expiry/burn/revoke, pickup/hash, and room derivation coverage |
| `npm run build` | Pass; **36/36 pages generated**, all four transfer guides, six alternatives, and three use cases statically rendered |
| `build_and_start` | Pass; production server started and `/api/health` returned 200 |
| Required live routes | All 200: `/`, `/nearby`, `/code-snippets`, `/txt-share`, `/open`, `/security`, representative guides, manifest, sitemap, robots, both llms files, offline, OG and Twitter images |
| Live drop workflow | Short link **302**, pickup **200**, first burn-view **200**, second view **410**, revoke **200** |
| Guard/setup checks | `javascript:` short URL rejected; `/sw.js` has no-store header; unconfigured WebAuthn returns honest **503** |

Next 16.4.6/Turbopack in this workspace does not print the legacy per-route first-load-KB table, so no bundle or Lighthouse numbers are invented. QR, JSZip, CodeMirror grammars, Supabase signaling, WebAuthn browser ceremonies and ZIP exploration are dynamically imported. Web font CSS variables, static RSC shells and route-level client islands are present in the production build.

## Exact Supabase / PostgreSQL migration steps

1. Create a Supabase project and open **SQL Editor**. Run `supabase/schema.sql`. It preserves existing `short_urls` rows, adds optional TTL/access/revoke columns, creates access tables, indexes and a private 50 MB `files` bucket. Access records reference `short_id`, so both the original numeric identity column and the fresh UUID schema remain compatible.
2. Set `DATABASE_URL` to the Supabase pooled Postgres connection for this portable Drizzle implementation. For a fresh/local database, apply the equivalent typed schema with `npx drizzle-kit push`. Do not point a production browser at the database; Drizzle runs only in server handlers.
3. Set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and server-only `SUPABASE_SERVICE_ROLE_KEY`. Optionally set `SUPABASE_STORAGE_BUCKET` if not using `files`.
4. Run `supabase/cleanup.sql`, then schedule a service-role Edge Function every 15 minutes. The function must call `blinkdrop_expired_objects()`, remove each returned Storage key, then delete corresponding access rows and `short_urls` metadata using the statements documented in that file. Storage deletion must succeed before metadata deletion.
5. Verify anonymous clients cannot read passkey/invite access tables. Server routes intentionally use the service role; public short-link read policy is limited to fragment/passphrase/public modes.

## Environment variables

### Required for the portable metadata layer

- `DATABASE_URL` — PostgreSQL/Drizzle connection; use Supabase pooled Postgres in production.
- `NEXT_PUBLIC_SITE_URL` — canonical production origin, for example `https://blinkdrop.app`.
- `NEXT_PUBLIC_SHORT_URL_BASE` — optional override when short links use another public origin; otherwise the canonical/forwarded request origin is used.

### Required for production Supabase Storage + cross-device Realtime

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` — server only

Without these, encrypted vault uploads use the clearly labeled local object adapter and Nearby uses the same-browser BroadcastChannel adapter. This is a functional development fallback, not simulated cloud infrastructure.

### Strongly recommended secrets

- `ROOM_HASH_SECRET` — prevents unsalted network-room derivation.
- `ACCESS_TOKEN_SECRET` — signs WebAuthn challenges and gated-download cookies.

### Optional TURN

- `NEXT_PUBLIC_TURN_URLS`
- `TURN_USERNAME`
- `TURN_CREDENTIAL`

Without TURN, public STUN remains configured and the UI explains that strict NATs may fail. Prefer short-lived TURN credentials from your provider.

### Optional WebAuthn

- `NEXT_PUBLIC_ENABLE_WEBAUTHN_GATING=true`
- `WEBAUTHN_RP_ID`
- `WEBAUTHN_RP_NAME`
- `WEBAUTHN_ORIGIN`
- `ACCESS_TOKEN_SECRET`

WebAuthn handlers use the Node runtime required by `@simplewebauthn/server`. The access migration must be applied.

### Optional email invites

- `NEXT_PUBLIC_ENABLE_EMAIL_INVITES=true`
- `RESEND_API_KEY`
- `INVITE_FROM_EMAIL`
- `ACCESS_TOKEN_SECRET`

### Optional redirect extension

- `ALLOWED_REDIRECT_HOSTS` — comma-separated additional HTTPS hosts; private/loopback targets remain blocked.

## Honest deployment notes

- The optional standalone WebSocket daemon is not included; the `SignalingAdapter` boundary is ready for one, while Supabase Realtime is the implemented serverless transport.
- PWA OS file-share intake requires the production service worker. Development returns setup guidance rather than pretending the share succeeded.
- Lighthouse targets are budgets, not claimed measurements. Actual INP/LCP/CLS must be measured on the deployment domain and target devices.
- Burn/revoke/expiry control future server delivery, not recipient copies. Fragment keys cannot be recovered. Nearby browser backgrounding and NAT behavior remain platform/network constraints.
