"use client";
import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { KeyRound, Laptop, LockKeyhole, Radio, Server, ShieldAlert, Smartphone } from "lucide-react";
import { SPRING_SNAPPY } from "@/lib/motion";

type RouteId = "nearby" | "fragment" | "passphrase" | "gated";

interface RouteSpec {
  id: RouteId;
  label: string;
  tag: string;
  summary: string;
  serverSees: string;
  keyLives: string;
  limit: string;
  bypassesServer: boolean;
  keyStopsAtBoundary: boolean;
  serverGated: boolean;
  toneVar: string;
  packetLabel: string;
  keyLabel: string;
}

const ROUTES: RouteSpec[] = [
  {
    id: "nearby",
    label: "Nearby P2P",
    tag: "DTLS DataChannel",
    summary: "Bytes stream directly between browsers on the same network or via QR room pairing. Signaling only introduces the peers.",
    serverSees: "Room code & SDP handshake only",
    keyLives: "Ephemeral DTLS session",
    limit: "No cloud cap",
    bypassesServer: true,
    keyStopsAtBoundary: true,
    serverGated: false,
    toneVar: "var(--success)",
    packetLabel: "64 KiB chunks",
    keyLabel: "direct",
  },
  {
    id: "fragment",
    label: "Fragment Key",
    tag: "Zero-knowledge",
    summary: "Your browser seals filename, MIME type, and bytes inside a BLKD v1 envelope. The 256-bit key stays after #k= and never crosses HTTP.",
    serverSees: "Opaque ciphertext + expiry",
    keyLives: "URL #k= fragment",
    limit: "50 MB encrypted",
    bypassesServer: false,
    keyStopsAtBoundary: true,
    serverGated: false,
    toneVar: "var(--success)",
    packetLabel: "BLKD ciphertext",
    keyLabel: "#k= stopped",
  },
  {
    id: "passphrase",
    label: "Passphrase",
    tag: "PBKDF2-SHA256",
    summary: "A random 16-byte salt and 210,000 PBKDF2 iterations derive the AES-256-GCM key locally. Share the link and passphrase separately.",
    serverSees: "Opaque ciphertext + salt",
    keyLives: "Sender / recipient memory",
    limit: "50 MB encrypted",
    bypassesServer: false,
    keyStopsAtBoundary: true,
    serverGated: false,
    toneVar: "var(--success)",
    packetLabel: "BLKD + 16B salt",
    keyLabel: "never sent",
  },
  {
    id: "gated",
    label: "Passkey / OTP",
    tag: "Server-gated",
    summary: "Access requires a WebAuthn passkey assertion or allowlisted email OTP before short-lived signed Storage URLs are issued.",
    serverSees: "Auth policy + signed URL grant",
    keyLives: "Server-gated authorization",
    limit: "50 MB gated",
    bypassesServer: false,
    keyStopsAtBoundary: false,
    serverGated: true,
    toneVar: "var(--warning)",
    packetLabel: "signed grant",
    keyLabel: "verified by API",
  },
];

export function TrustRouteExplorer() {
  const [activeId, setActiveId] = useState<RouteId>("fragment");
  const reduced = useReducedMotion();
  const route = ROUTES.find((item) => item.id === activeId) ?? ROUTES[1]!;

  return (
    <section className="border-t border-hairline px-5 py-24 md:px-8">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 className="m-0 max-w-xl text-balance text-3xl font-medium tracking-[-.042em] md:text-4xl">
              <span className="mb-3 flex items-center gap-2 text-[11px] font-medium tracking-normal text-[#10b981]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#10b981]" />
                Interactive routing simulator
              </span>
              Pick a path. Watch the bytes.
            </h2>
            <p className="mb-0 mt-3 max-w-lg text-pretty text-[13px] leading-6 text-secondary">
              Every transfer mode makes its trust boundary explicit before you share. Select a route
              to see what stays in your browser and what touches infrastructure.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Transfer route trust modes"
            className="inline-flex flex-wrap gap-1 rounded-xl border border-hairline bg-surface p-1"
          >
            {ROUTES.map((item) => {
              const selected = item.id === activeId;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveId(item.id)}
                  className={`relative rounded-lg px-3 py-2 text-[12px] font-medium transition-[color,transform] duration-150 ease-[var(--ease-out)] active:scale-[0.97] ${
                    selected ? "text-primary" : "text-muted hover:text-secondary"
                  }`}
                >
                  {selected && (
                    <motion.span
                      layoutId="route-explorer-pill"
                      transition={SPRING_SNAPPY}
                      className="absolute inset-0 rounded-lg border border-hairline bg-elevated"
                    />
                  )}
                  <span className="relative whitespace-nowrap">{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-8 overflow-hidden rounded-2xl border border-hairline bg-surface p-2 shadow-[0_24px_60px_-30px_rgba(0,0,0,.6)]">
          <div className="surface-grid rounded-xl border border-hairline bg-canvas p-5 md:p-8">
            {/* Interactive route schematic */}
            <div className="relative">
              <svg
                viewBox="0 0 820 220"
                className="h-auto w-full"
                fill="none"
                role="img"
                aria-label={`${route.label} data path schematic`}
              >
                {/* Boundary line between browser and server */}
                <line
                  x1="286"
                  y1="26"
                  x2="286"
                  y2="194"
                  stroke="var(--hairline-strong)"
                  strokeDasharray="4 5"
                />
                <text
                  x="274"
                  y="20"
                  textAnchor="end"
                  fill="var(--text-muted)"
                  fontSize="9.5"
                  fontFamily="var(--font-geist-mono)"
                >
                  Sender browser
                </text>
                <text
                  x="298"
                  y="20"
                  textAnchor="start"
                  fill="var(--text-muted)"
                  fontSize="9.5"
                  fontFamily="var(--font-geist-mono)"
                >
                  Trust boundary
                </text>

                {/* Direct P2P arc (top) */}
                <path
                  d="M150 96 C 240 24, 580 24, 670 96"
                  stroke={route.bypassesServer ? "var(--success)" : "var(--hairline)"}
                  strokeWidth={route.bypassesServer ? 1.75 : 1}
                  strokeDasharray={route.bypassesServer ? undefined : "4 5"}
                  className="transition-[stroke,opacity] duration-300"
                />

                {/* Relay / Vault path (middle) */}
                <path
                  d="M150 116 L 352 116 M468 116 L 670 116"
                  stroke={route.bypassesServer ? "var(--hairline)" : "var(--hairline-strong)"}
                  strokeWidth={route.bypassesServer ? 1 : 1.5}
                />

                {/* Key line (bottom) */}
                <path
                  d={route.keyStopsAtBoundary ? "M150 146 L 280 146" : "M150 146 L 352 146"}
                  stroke={route.bypassesServer ? "var(--hairline)" : route.serverGated ? "var(--warning)" : "var(--success)"}
                  strokeWidth="1.25"
                  strokeDasharray="3 3"
                  opacity={route.bypassesServer ? 0.25 : 0.9}
                />
                {route.keyStopsAtBoundary && !route.bypassesServer && (
                  <line
                    x1="286"
                    y1="134"
                    x2="286"
                    y2="158"
                    stroke="var(--warning)"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                )}

                {/* Animated packets */}
                {!reduced && route.bypassesServer && (
                  <>
                    <motion.circle
                      key={`p2p-${route.id}`}
                      r="4"
                      fill="var(--success)"
                      animate={{
                        cx: [150, 260, 410, 560, 670],
                        cy: [96, 48, 42, 48, 96],
                        opacity: [0, 1, 1, 1, 0],
                      }}
                      transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
                    />
                    <motion.circle
                      key={`p2p-ack-${route.id}`}
                      r="3"
                      fill="var(--text-primary)"
                      animate={{
                        cx: [670, 560, 410, 260, 150],
                        cy: [96, 48, 42, 48, 96],
                        opacity: [0, 0.85, 0.85, 0.85, 0],
                      }}
                      transition={{ duration: 2.2, delay: 1.1, repeat: Infinity, ease: "easeInOut" }}
                    />
                  </>
                )}

                {!reduced && !route.bypassesServer && (
                  <>
                    <motion.circle
                      key={`vault-in-${route.id}`}
                      r="3.5"
                      fill="var(--text-primary)"
                      animate={{ cx: [150, 350], opacity: [0, 1, 0] }}
                      cy="116"
                      transition={{ duration: 1.8, repeat: Infinity, ease: "easeOut" }}
                    />
                    <motion.circle
                      key={`vault-out-${route.id}`}
                      r="3.5"
                      fill={route.serverGated ? "var(--warning)" : "var(--success)"}
                      animate={{ cx: [470, 670], opacity: [0, 1, 0] }}
                      cy="116"
                      transition={{ duration: 1.8, delay: 0.75, repeat: Infinity, ease: "easeOut" }}
                    />
                    <motion.circle
                      key={`key-${route.id}`}
                      r="3"
                      fill={route.serverGated ? "var(--warning)" : "var(--success)"}
                      animate={
                        route.keyStopsAtBoundary
                          ? { cx: [150, 272, 272], opacity: [0, 1, 0] }
                          : { cx: [150, 350], opacity: [0, 1, 0] }
                      }
                      cy="146"
                      transition={{ duration: 1.9, repeat: Infinity, ease: "easeOut" }}
                    />
                  </>
                )}

                {/* Packet labels */}
                <text
                  x="410"
                  y={route.bypassesServer ? "32" : "104"}
                  textAnchor="middle"
                  fill={route.bypassesServer ? "var(--success)" : "var(--text-secondary)"}
                  fontSize="10"
                  fontFamily="var(--font-geist-mono)"
                >
                  {route.packetLabel}
                </text>
                {!route.bypassesServer && (
                  <text
                    x="218"
                    y="168"
                    textAnchor="middle"
                    fill={route.serverGated ? "var(--warning)" : "var(--success)"}
                    fontSize="9.5"
                    fontFamily="var(--font-geist-mono)"
                  >
                    {route.keyLabel}
                  </text>
                )}

                {/* Sender Node */}
                <g transform="translate(50 76)">
                  <rect width="100" height="84" rx="12" fill="var(--surface)" stroke="var(--hairline-strong)" />
                  <Laptop x="40" y="20" width="20" height="20" strokeWidth={1.5} color="var(--text-primary)" />
                  <text x="50" y="66" textAnchor="middle" fill="var(--text-primary)" fontSize="10.5" fontFamily="var(--font-geist-sans)">
                    Sender
                  </text>
                </g>

                {/* Server / Storage Node */}
                <g transform="translate(354 76)" opacity={route.bypassesServer ? 0.35 : 1}>
                  <rect
                    width="112"
                    height="84"
                    rx="12"
                    fill="var(--surface)"
                    stroke={route.serverGated ? "var(--warning)" : "var(--hairline-strong)"}
                  />
                  {route.serverGated ? (
                    <ShieldAlert x="46" y="20" width="20" height="20" strokeWidth={1.5} color="var(--warning)" />
                  ) : (
                    <Server x="46" y="20" width="20" height="20" strokeWidth={1.5} color="var(--text-secondary)" />
                  )}
                  <text x="56" y="64" textAnchor="middle" fill="var(--text-secondary)" fontSize="10" fontFamily="var(--font-geist-sans)">
                    {route.bypassesServer ? "Signaling only" : route.serverGated ? "Auth Gate" : "Blind Vault"}
                  </text>
                </g>

                {/* Recipient Node */}
                <g transform="translate(670 76)">
                  <rect width="100" height="84" rx="12" fill="var(--surface)" stroke="var(--hairline-strong)" />
                  <Smartphone x="40" y="20" width="20" height="20" strokeWidth={1.5} color="var(--text-primary)" />
                  <text x="50" y="66" textAnchor="middle" fill="var(--text-primary)" fontSize="10.5" fontFamily="var(--font-geist-sans)">
                    Recipient
                  </text>
                </g>
              </svg>
            </div>

            {/* Live description strip */}
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={route.id}
                initial={reduced ? { opacity: 1 } : { opacity: 0, filter: "blur(2px)", y: 4 }}
                animate={{ opacity: 1, filter: "blur(0px)", y: 0 }}
                exit={reduced ? { opacity: 0 } : { opacity: 0, filter: "blur(2px)", y: -4 }}
                transition={{ duration: reduced ? 0 : 0.18, ease: [0.23, 1, 0.32, 1] }}
                className="mt-6 grid gap-6 border-t border-hairline pt-6 lg:grid-cols-[1.2fr_1fr]"
              >
                <div>
                  <div className="flex items-center gap-2.5">
                    {route.id === "nearby" ? (
                      <Radio size={14} style={{ color: route.toneVar }} />
                    ) : route.id === "gated" ? (
                      <LockKeyhole size={14} style={{ color: route.toneVar }} />
                    ) : (
                      <KeyRound size={14} style={{ color: route.toneVar }} />
                    )}
                    <span className="text-[13px] font-medium text-primary">{route.label}</span>
                    <span className="pill py-0.5 text-[10px]" style={{ color: route.toneVar }}>
                      {route.tag}
                    </span>
                  </div>
                  <p className="mb-0 mt-2.5 max-w-xl text-pretty text-[13px] leading-6 text-secondary">
                    {route.summary}
                  </p>
                </div>

                <dl className="m-0 grid grid-cols-1 gap-3 sm:grid-cols-3 lg:grid-cols-1 lg:gap-2">
                  <div className="flex flex-col justify-between gap-1 rounded-lg border border-hairline bg-surface px-3.5 py-2.5 sm:flex-col lg:flex-row lg:items-center">
                    <dt className="text-[11px] text-muted">Server sees</dt>
                    <dd className="numeric m-0 text-[11px] text-primary">{route.serverSees}</dd>
                  </div>
                  <div className="flex flex-col justify-between gap-1 rounded-lg border border-hairline bg-surface px-3.5 py-2.5 sm:flex-col lg:flex-row lg:items-center">
                    <dt className="text-[11px] text-muted">Key boundary</dt>
                    <dd className="numeric m-0 text-[11px] text-primary">{route.keyLives}</dd>
                  </div>
                  <div className="flex flex-col justify-between gap-1 rounded-lg border border-hairline bg-surface px-3.5 py-2.5 sm:flex-col lg:flex-row lg:items-center">
                    <dt className="text-[11px] text-muted">Payload limit</dt>
                    <dd className="numeric m-0 text-[11px] text-primary">{route.limit}</dd>
                  </div>
                </dl>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}
