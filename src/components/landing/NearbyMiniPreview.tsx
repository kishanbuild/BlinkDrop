"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { ArrowRight, Laptop, QrCode, Radio, Smartphone } from "lucide-react";

export function NearbyMiniPreview() {
  const reduced = useReducedMotion();

  return (
    <div className="surface-card overflow-hidden rounded-2xl p-2">
      <div className="surface-grid relative flex min-h-[416px] flex-col justify-between overflow-hidden rounded-xl border border-hairline bg-canvas p-5">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-2 text-[11.5px] font-medium text-secondary">
            <span className="h-1.5 w-1.5 rounded-full bg-[#10b981] shadow-[0_0_8px_rgba(16,185,129,.8)]" />
            Nearby radar preview
          </span>
          <span className="numeric rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[9.5px] text-[#34d399]">
            DTLS direct
          </span>
        </div>

        <div className="relative mx-auto my-2 flex h-[236px] w-[236px] items-center justify-center">
          <div className="absolute inset-0 rounded-full border border-hairline" />
          <div className="absolute inset-7 rounded-full border border-hairline-strong/70" />
          <div className="absolute inset-14 rounded-full border border-hairline" />
          {!reduced && <div className="radar-sweep absolute inset-0 rounded-full" />}
          {!reduced && (
            <motion.div
              className="absolute inset-0 rounded-full border border-[#10b981]/35"
              animate={{ scale: [0.45, 1.05], opacity: [0.55, 0] }}
              transition={{ duration: 2.8, repeat: Infinity, ease: "easeOut" }}
            />
          )}

          <div className="relative z-10 grid h-14 w-14 place-items-center rounded-2xl border border-hairline-strong bg-elevated text-primary shadow-[0_0_32px_-6px_rgba(16,185,129,.45)]">
            <Laptop size={22} strokeWidth={1.5} />
            <span className="absolute -bottom-1 -right-1 h-3 w-3 rounded-full border-2 border-canvas bg-[#10b981]" />
          </div>

          <motion.div
            className="absolute right-2 top-6 z-10 flex flex-col items-center gap-1"
            animate={reduced ? undefined : { y: [0, -5, 0] }}
            transition={{ duration: 3.4, repeat: Infinity, ease: "easeInOut" }}
          >
            <div className="grid h-11 w-11 place-items-center rounded-xl border border-emerald-500/40 bg-surface text-primary shadow-[0_10px_28px_rgba(0,0,0,.55)]">
              <Smartphone size={17} strokeWidth={1.5} />
            </div>
            <span className="numeric rounded bg-surface/90 px-1.5 py-0.5 text-[8.5px] text-[#34d399]">
              LAN · 64 KiB
            </span>
          </motion.div>

          <motion.div
            className="absolute bottom-4 left-2 z-10 flex items-center gap-1.5 rounded-lg border border-hairline-strong bg-surface/95 px-2.5 py-1.5 text-[9.5px] text-secondary shadow-lg backdrop-blur-sm"
            animate={reduced ? undefined : { y: [0, 4, 0] }}
            transition={{ duration: 3.8, repeat: Infinity, ease: "easeInOut" }}
          >
            <QrCode size={12} style={{ color: "var(--success)" }} />
            <span className="numeric">6-digit room</span>
          </motion.div>
        </div>

        <div className="flex flex-col gap-2.5">
          <p className="m-0 text-center text-[11.5px] leading-5 text-muted">
            Preview — launch Nearby P2P to discover Wi-Fi peers or pair via QR.
          </p>
          <Link href="/nearby" className="btn-primary group w-full">
            <Radio size={14} strokeWidth={1.7} />
            Launch Nearby P2P
            <ArrowRight
              size={14}
              className="transition-transform duration-150 ease-[var(--ease-out)] group-hover:translate-x-0.5"
            />
          </Link>
        </div>
      </div>
    </div>
  );
}
