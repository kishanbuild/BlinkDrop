# BlinkDrop — Full Rebuild Audit

Audit source: `https://github.com/kishanbuild/BlinkDrop` (current `main`, formerly documented as `thekishandev/BlinkDrop`). The supplied workspace was a minimal Next.js/PostgreSQL starter, so upstream contracts were imported and rebuilt rather than assumed to exist locally.

## Feature Parity & Expansion Matrix

| Feature | Original BlinkDrop | Unified Implementation | Mode | Status |
|---|---|---|---|---|
| Files / folders | Single and multi-file ZIP, 50 MB ceiling | Recursive folder ingestion, JSZip batching, real staged progress, 50 MB preflight and P2P handoff | Global Link | Rebuilt + expanded |
| AES-256-GCM | `BLKD` v1 key-fragment and PBKDF2 passphrase envelopes | Byte-compatible 34-byte header, authenticated filename/MIME/payload | Both viewers | Preserved |
| Filename privacy | Sanitized plaintext storage name (verified leak) | `public/<CSPRNG-16>.blinkdrop` whenever encryption is on; original name only in ciphertext | Global Link | Fixed + tested |
| Short links | `POST /api/short-url`, validated 302 at `/[slug]` | Same contracts plus TTL, atomic open count, burn, revoke and spent states | Global Link | Preserved + expanded |
| Offline QR | Local `qrcode` SVG/PNG | Local QR with corner frame, copy/share and PNG export | Both | Rebuilt |
| Code studio | CodeMirror 6, eight eagerly loaded languages | Twelve lazy-loaded languages, wrap/counts, draft persistence, seal shortcut | Global Link | Expanded |
| Markdown | Editor and encrypted share | Write/Split/Preview, safe GFM, autosave, reading statistics | Global Link | Expanded |
| Decrypt viewer | Remote `?src` + `#k`, passphrase and basic preview | Local/offline `.blinkdrop`, rich media/code/Markdown, ZIP explorer and gated access handoff | Global Link | Expanded |
| Nearby transfer | Not present | Genuine WebRTC DataChannels, chunking/backpressure, discovery/pairing, ICE stats, text push | Nearby | New |
| Signaling | Not present | Supabase Realtime adapter when configured; explicit same-browser BroadcastChannel development adapter | Nearby | New / honestly gated |
| Expiration / burn | Not present | 1h/24h/7d/30d, optional burn-after-one-open, atomic enforcement | Global Link | New |
| Creator revocation | Not present | CSPRNG delete token, server stores SHA-256 only, authenticated revoke | Global Link | New |
| Passkey / invites | Not present | Server-gated APIs and storage authorization; unavailable UI explains missing provider/migration config | Global Link | Optional, environment gated |
| Transfer history | Not present | Persistent drop/revoke records and live P2P/vault telemetry drawer | Both | New |
| PWA | Not present | Manifest, share target, offline shell, install flows, mobile navigation | Both | New |
| SEO / AEO | Basic metadata | SSG guides, comparisons, JSON-LD, dynamic social cards, sitemap/robots, llms indexes | Public routes | New |

## Unified Five-Layer Architecture Blueprint

### Layer 1: Clients & Installable PWA
Next.js App Router RSC shells surround narrow client islands. The typed manifest, service worker, OS share target, safe-area mobile navigation and install prompts provide standalone behavior. P2P receive uses ordered 64 KiB DataChannel frames with backpressure; Blob assembly is the compatible receive fallback, with large-file memory guidance. OPFS/File System Access capability is detected and reported rather than faked.

### Layer 2: Edge, SEO & AEO
Public pages use server components and static generation. Hub-and-spoke transfer, alternative and use-case guides share real product workbenches. Metadata, canonicals, JSON-LD, dynamic OG/Twitter images, `sitemap.xml`, `robots.txt`, `llms.txt` and `llms-full.txt` describe the same visible behavior.

### Layer 3: Signaling & Access Control
Supabase Realtime Presence discovers peers and Broadcast carries SDP/ICE. `/api/network-room` returns only a salted SHA-256 network-room identifier. Six-digit rooms and QR pairing work across networks. Short-link, room, revoke and access endpoints use per-IP sliding-window limits. WebAuthn/email invites are server gated and explicitly disabled until their flags, SQL and provider configuration exist. An optional WS adapter can implement the same `SignalingAdapter` contract.

### Layer 4: Live P2P Data Plane
WebRTC DTLS protects ordered DataChannels. The sender chunks actual `File.arrayBuffer()` data, respects `bufferedAmountLowThreshold`, and frames manifests/chunks/completion. The receiver authenticates the manifest, assembles bytes and exposes a real download. `getStats()` identifies the selected candidate pair and host/srflx/relay route; displayed rates come from measured byte deltas, never timers or simulations.

### Layer 5: Async Vault Data Plane
The browser seals payloads using Web Crypto AES-256-GCM `BLKD` v1. Mode `0x01` keeps the random 256-bit key in `#k=`; mode `0x02` derives locally with PBKDF2-SHA256/210,000 rounds. Objects use opaque keys. Supabase Storage is the production object adapter; this sandbox uses an explicitly labeled local encrypted-object adapter with PostgreSQL metadata through Drizzle so the complete workflow is testable. Metadata enforces expiry, burn and revocation.

## Security, Performance & Migration Strategy

- Run `supabase/schema.sql` once in the Supabase SQL editor. It uses `create table if not exists` and `alter table ... add column if not exists`, preserving old rows. Run `supabase/cleanup.sql` from pg_cron or a scheduled Edge Function; it deletes expired/burned/revoked rows and returns storage keys for object removal.
- Set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` for production storage/realtime. Keep the service key server-only. `DATABASE_URL` remains required for Drizzle metadata in this portable implementation; it may be the Supabase pooled Postgres URL.
- TURN is optional. Without `NEXT_PUBLIC_TURN_URLS`, `TURN_USERNAME`, and `TURN_CREDENTIAL`, only public STUN is configured and restrictive NATs may require a relay; the UI states this honestly.
- Passkeys require `NEXT_PUBLIC_ENABLE_WEBAUTHN_GATING=true`, WebAuthn RP ID/origin values and the access tables. Invites require `NEXT_PUBLIC_ENABLE_EMAIL_INVITES=true`, `RESEND_API_KEY`, `INVITE_FROM_EMAIL`, and `ACCESS_TOKEN_SECRET`. Neither client flag alone enables enforcement.
- CodeMirror languages, QR, JSZip, Markdown and WebRTC code are split into interactive/dynamic modules. Motion respects reduced-motion and animates composited properties. Fonts use `next/font/google` CSS variables.
- Package manager: **npm**, because the supplied workspace and lockfile constraints are npm-based. Next.js 16.4 / React 19.2 are retained after installing compatible CodeMirror packages. Tailwind CSS is v4; no v3 config is used.

## Verified Original Defects Addressed

1. Encrypted upload object names no longer include the source filename; a regression test asserts this.
2. Geist and Geist Mono are wired through Next font variables, including numeric tabular rendering.
3. Legacy template dependencies and decorative clutter are absent; Lucide is the only icon set.
4. Language extensions load on selection, with JSON, SQL, YAML and Bash added.
5. `/`, `/nearby`, `/code-snippets`, `/txt-share`, and `/open` are RSC entries exporting distinct metadata.
6. Reserved slugs, redirect validation, private-address blocking, rate limits and no-store/noindex behavior remain enforced.

## Honest Boundaries

A `#k=` fragment is zero knowledge: the server receives neither key nor plaintext. Passphrase mode also keeps plaintext local, although passphrase strength determines resistance to guessing. Passkey and invite-only modes are **server gated**, not falsely described as zero-knowledge links. BroadcastChannel fallback connects tabs in one browser profile only; cross-device discovery needs Supabase Realtime or another signaling adapter. WebRTC relay and direct-route labels come from ICE stats. No peer, transfer rate, upload success or access decision is simulated.
