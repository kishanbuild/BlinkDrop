import type { Metadata } from "next";
import { ArrowUpRight, ShieldCheck } from "lucide-react";
import { BlueprintFrame } from "@/components/visuals/BlueprintFrame";
import { EnvelopeDiagram } from "@/components/visuals/EnvelopeDiagram";
import { GITHUB_REPO_URL, SITE_NAME, absoluteUrl } from "@/lib/site";

const title = "Security & Encryption Architecture";
const description =
  "Inspect BlinkDrop's BLKD v1 AES-256-GCM envelope, WebRTC DTLS transport, URL-fragment keys, PBKDF2, SSRF defenses, and server-gated access model.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/security" },
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    url: absoluteUrl("/security"),
    title: `${title} · ${SITE_NAME}`,
    description,
  },
  twitter: {
    card: "summary_large_image",
    title: `${title} · ${SITE_NAME}`,
    description,
  },
};

const modes = [
  [
    "#k= fragment",
    "Browser only",
    "AES-256-GCM; random 256-bit key",
    "Key, filename, MIME, payload",
    "Zero knowledge for content",
  ],
  [
    "Passphrase",
    "Browser only",
    "PBKDF2-SHA256 · 210,000 · random salt",
    "Derived key and passphrase; ciphertext remains encrypted",
    "Zero knowledge, subject to passphrase strength",
  ],
  [
    "Passkey",
    "Server verified",
    "WebAuthn assertion before signed URL",
    "Identity assertion and access policy",
    "Server gated; not represented as #k= zero knowledge",
  ],
  [
    "Invite only",
    "Server verified",
    "Allowlisted email + expiring OTP",
    "Email, OTP hash and access policy",
    "Server gated; not represented as #k= zero knowledge",
  ],
  [
    "Public",
    "Server read",
    "No confidentiality mode",
    "Payload by design",
    "Use only for non-sensitive content",
  ],
] as const;

export default function SecurityPage() {
  return (
    <main className="px-5 py-14 md:px-8">
      <div className="mx-auto max-w-[1040px]">
        <header className="max-w-[780px]">
          <p className="eyebrow">SECURITY / THREAT MODEL / BLKD V1</p>
          <h1 className="mb-0 mt-4 text-balance text-4xl font-medium leading-tight tracking-[-.05em] md:text-6xl">
            The boundary is the feature.
          </h1>
          <p className="mt-5 text-pretty text-[13px] leading-7 text-secondary">
            BlinkDrop does not use “encrypted” as a synonym for private. This page distinguishes
            direct transport, zero-knowledge content encryption, and server-gated identity. Inspect
            the byte layout and decide which mode fits your threat model.
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            <span className="pill" style={{ color: "var(--success)" }}>
              <ShieldCheck size={12} />
              AES-256-GCM
            </span>
            <span className="pill">Web Crypto CSPRNG</span>
            <span className="pill">No key recovery</span>
          </div>
        </header>

        <BlueprintFrame className="mt-16">
          <section className="rounded-2xl border border-hairline bg-surface p-5 md:p-8">
            <h2 className="m-0 text-2xl font-medium tracking-[-.04em]">
              The actual 34-byte BLKD header
            </h2>
            <p className="max-w-2xl text-[12px] leading-6 text-secondary">
              Hover or tap a segment. The plaintext inside AES-GCM begins with a four-byte
              big-endian metadata length, UTF-8 JSON containing name and type, then the original
              payload bytes.
            </p>
            <EnvelopeDiagram expanded />
            <pre className="numeric mt-6 overflow-auto rounded-xl border border-hairline bg-canvas p-4 text-[10px] leading-6 text-secondary">
              {`[4B "BLKD"] [1B 0x01] [1B Mode] [16B Salt] [12B IV]\n[AES-256-GCM ciphertext + 16B authentication tag]\n\nMode 0x01: raw random key → base64url → #k=\nMode 0x02: PBKDF2-SHA256(passphrase, salt, 210000) → AES-256`}
            </pre>
          </section>
        </BlueprintFrame>

        <section className="mt-20">
          <p className="eyebrow">ACCESS MODE TRUST MATRIX</p>
          <h2 className="mb-0 mt-3 text-3xl font-medium tracking-[-.04em]">
            Who has to be trusted?
          </h2>
          <div className="mt-6 overflow-x-auto rounded-2xl border border-hairline bg-surface p-2">
            <table className="w-full min-w-[850px] border-collapse text-left text-[10px]">
              <thead>
                <tr>
                  {[
                    "Mode",
                    "Key / identity boundary",
                    "Mechanism",
                    "Server does not receive",
                    "Honest classification",
                  ].map((head) => (
                    <th key={head} className="border-b border-hairline p-4 font-medium text-muted">
                      {head}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {modes.map((row) => (
                  <tr key={row[0]}>
                    {row.map((cell, index) => (
                      <td
                        key={index}
                        className={`border-b border-hairline p-4 leading-5 ${
                          index === 0 ? "text-primary" : "text-secondary"
                        }`}
                      >
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <div className="mt-20 grid gap-4 md:grid-cols-2">
          <section className="rounded-2xl border border-hairline bg-surface p-6">
            <p className="eyebrow">LIVE P2P DATA PLANE</p>
            <h2 className="text-xl font-medium tracking-tight">
              WebRTC DTLS, not storage encryption
            </h2>
            <p className="text-[12px] leading-7 text-secondary">
              Nearby uses ordered DataChannels. DTLS protects transport between peers; STUN
              discovers candidates and TURN relays encrypted transport when necessary. Signaling
              sees SDP and ICE metadata, not file chunks. Presence and room codes are not
              substitutes for recipient verification.
            </p>
            <ul className="space-y-2 pl-4 text-[11px] leading-6 text-muted">
              <li>64 KiB chunks and bufferedAmount backpressure</li>
              <li>File-level acknowledgements and retry after hiccups</li>
              <li>Selected ICE candidate pair determines route labels</li>
              <li>OPFS streaming where supported; explicit Blob fallback</li>
            </ul>
          </section>
          <section className="rounded-2xl border border-hairline bg-surface p-6">
            <p className="eyebrow">APPLICATION GUARDRAILS</p>
            <h2 className="text-xl font-medium tracking-tight">
              Validation before every redirect
            </h2>
            <p className="text-[12px] leading-7 text-secondary">
              Short links use rejection-sampled CSPRNG base62 slugs and reserved-route checks.
              Destinations must use HTTPS (apart from same-origin local development), match the
              viewer or Storage allowlist, contain no embedded credentials, and avoid private,
              loopback, link-local and metadata hosts.
            </p>
            <ul className="space-y-2 pl-4 text-[11px] leading-6 text-muted">
              <li>Sliding-window per-IP endpoint rate limits</li>
              <li>Atomic expiry, burn and revocation content claims</li>
              <li>SHA-256 delete-token hashes and timing-safe comparison</li>
              <li>nosniff, DENY framing, referrer and permissions headers</li>
            </ul>
          </section>
        </div>

        <section className="mt-20 rounded-2xl border border-amber-500/20 bg-amber-500/5 p-6">
          <p className="eyebrow" style={{ color: "var(--warning)" }}>
            LIMITS & OPERATIONAL SECURITY
          </p>
          <h2 className="text-xl font-medium tracking-tight">
            Encryption cannot undo a recipient copy.
          </h2>
          <p className="mb-0 max-w-3xl text-[12px] leading-7 text-secondary">
            Expiration, burn and revoke control future server delivery, not screenshots or
            downloaded files. Browser extensions, compromised endpoints, network metadata and weak
            passphrases remain outside the BLKD guarantee. Static TURN credentials are sensitive;
            prefer short-lived provider credentials. Rotate exposed secrets and use an audited
            enterprise secrets manager when organizational policy requires identity and logs.
          </p>
        </section>

        <div className="mt-10 flex flex-wrap gap-3">
          <a href={GITHUB_REPO_URL} target="_blank" rel="noreferrer" className="btn-secondary">
            Inspect upstream source <ArrowUpRight size={13} />
          </a>
          <a
            href={`${GITHUB_REPO_URL}/blob/main/src/lib/crypto.ts`}
            target="_blank"
            rel="noreferrer"
            className="btn-secondary"
          >
            Original crypto contract <ArrowUpRight size={13} />
          </a>
        </div>
      </div>
    </main>
  );
}
