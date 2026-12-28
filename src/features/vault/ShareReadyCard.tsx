"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Link2, Plus, Share2, ShieldCheck } from "lucide-react";
import { CheckDraw, CopyButton } from "@/components/ui/Controls";
import { QrFrame } from "@/components/visuals/QrFrame";
import { useCipherText } from "@/hooks/useCipherText";
import { SPRING_SMOOTH } from "@/lib/motion";
import type { SealedDrop } from "./uploader";

export function ShareReadyCard({
  result,
  ttl,
  onReset,
}: {
  result: SealedDrop;
  ttl: string;
  onReset: () => void;
}) {
  const [remaining, setRemaining] = useState("");
  const cipherId = useCipherText(result.id);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const update = () => {
      if (!result.expiresAt) {
        setRemaining("No expiry");
        return;
      }
      const seconds = Math.max(0, (new Date(result.expiresAt).getTime() - Date.now()) / 1000);
      const days = Math.floor(seconds / 86400);
      const hours = Math.floor((seconds % 86400) / 3600);
      const minutes = Math.floor((seconds % 3600) / 60);
      setRemaining(
        days
          ? `${days}d ${hours}h`
          : hours
            ? `${hours}h ${minutes}m`
            : `${minutes}m ${Math.floor(seconds % 60)}s`,
      );
    };
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [result.expiresAt]);

  return (
    <motion.div
      key="share"
      initial={
        reducedMotion
          ? { opacity: 0 }
          : { opacity: 0, scale: 0.98, clipPath: "inset(4% round 12px)" }
      }
      animate={{ opacity: 1, scale: 1, clipPath: "inset(0% round 12px)" }}
      transition={reducedMotion ? { duration: 0.14 } : SPRING_SMOOTH}
      className="grid gap-3 rounded-xl border border-hairline bg-canvas p-4 sm:grid-cols-[196px_1fr] sm:p-5"
    >
      <div className="grid place-items-center rounded-xl border border-hairline bg-surface p-4">
        <QrFrame value={result.shortUrl} size={156} />
      </div>
      <div className="flex min-w-0 flex-col justify-center rounded-xl border border-hairline bg-surface p-4 sm:p-5">
        <div className="flex items-center gap-3">
          <CheckDraw size={30} />
          <div>
            <p className="m-0 text-[11px] font-medium" style={{ color: "var(--success)" }}>
              Sealed &amp; ready
            </p>
            <h2 className="m-0 mt-0.5 text-lg font-medium tracking-[-.03em]">
              Your drop is ready to share.
            </h2>
          </div>
        </div>
        <div className="mt-4 flex items-center gap-2 rounded-lg border border-hairline bg-canvas p-1.5 pl-3">
          <Link2 size={14} className="shrink-0 text-muted" />
          <input
            readOnly
            value={result.shortUrl}
            onFocus={(event) => event.target.select()}
            className="numeric min-w-0 flex-1 bg-transparent text-[10.5px] text-secondary outline-none"
            aria-label="Share link"
          />
          <CopyButton value={result.shortUrl} className="min-h-8 shrink-0 px-3 text-[11px]" />
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          <span className="pill text-[10px]" style={{ color: "var(--success)" }}>
            <ShieldCheck size={11} />
            {result.accessMode === "e2ee_fragment"
              ? "AES-256-GCM · #k="
              : result.accessMode === "e2ee_passphrase"
                ? "AES-256-GCM · passphrase"
                : result.accessMode.replace("_", " ")}
          </span>
          <span className="pill numeric text-[10px]" style={{ color: "var(--warning)" }}>
            Expires in {remaining || ttl}
          </span>
          {result.pickupCode && (
            <span className="pill numeric text-[10px]">
              Pickup {result.pickupCode.slice(0, 3)} {result.pickupCode.slice(3)}
            </span>
          )}
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            className="btn-primary min-h-9 text-[12px]"
            onClick={() => {
              if (navigator.share) {
                void navigator.share({
                  title: "BlinkDrop encrypted drop",
                  url: result.shortUrl,
                });
              } else {
                void navigator.clipboard.writeText(result.shortUrl).catch(() => undefined);
              }
            }}
          >
            <Share2 size={13} />
            Share
          </button>
          <button type="button" className="btn-secondary min-h-9 text-[12px]" onClick={onReset}>
            <Plus size={13} />
            New drop
          </button>
        </div>
        <div className="mt-4 flex items-center justify-between border-t border-hairline pt-2.5 text-[9.5px] text-muted">
          <span>
            Object <span className="numeric text-secondary">{cipherId}.blinkdrop</span>
          </span>
          <span className="numeric uppercase">{result.storageProvider}</span>
        </div>
      </div>
    </motion.div>
  );
}
