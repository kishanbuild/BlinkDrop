"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Check, Copy, Download, Plus, Share2 } from "lucide-react";
import { CheckDraw } from "@/components/ui/Controls";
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
  const [copied, setCopied] = useState(false);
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

  const displayUrl = result.shortUrl.replace(/^https?:\/\//, "");

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(result.shortUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard blocked
    }
  };

  const handleDownloadQr = async () => {
    const QRCode = await import("qrcode");
    const data = await QRCode.toDataURL(result.shortUrl, {
      errorCorrectionLevel: "Q",
      margin: 2,
      width: 1024,
      color: { dark: "#09090B", light: "#FFFFFF" },
    });
    const anchor = document.createElement("a");
    anchor.href = data;
    anchor.download = `blinkdrop-${result.id}.png`;
    anchor.click();
  };

  const securityLabel =
    result.accessMode === "e2ee_fragment"
      ? "AES-256-GCM · #k= local"
      : result.accessMode === "e2ee_passphrase"
        ? "AES-256-GCM · passphrase"
        : result.accessMode.replace("_", " ");

  return (
    <motion.div
      key="share"
      initial={
        reducedMotion
          ? { opacity: 0 }
          : { opacity: 0, scale: 0.985, y: 6 }
      }
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={reducedMotion ? { duration: 0.14 } : SPRING_SMOOTH}
      className="flex flex-col gap-5 rounded-xl border border-hairline bg-canvas p-5"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <CheckDraw size={24} />
          <h2 className="m-0 text-[15px] font-semibold tracking-[-.025em] text-primary">
            Ready to share
          </h2>
        </div>
        <span className="numeric rounded-full border border-hairline bg-surface px-2.5 py-0.5 text-[10.5px] text-secondary">
          {remaining || ttl}
        </span>
      </div>

      <div className="flex flex-col items-center gap-2.5 py-1">
        <QrFrame value={result.shortUrl} size={136} showDownload={false} />
        <button
          type="button"
          onClick={() => void handleDownloadQr()}
          className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] text-muted transition-colors duration-150 hover:text-primary"
        >
          <Download size={12} strokeWidth={1.6} />
          Save QR PNG
        </button>
      </div>

      <div className="flex items-center gap-2 rounded-xl border border-hairline-strong/80 bg-surface p-1.5 pl-3.5">
        <input
          readOnly
          value={displayUrl}
          onFocus={(event) => event.target.select()}
          className="numeric min-w-0 flex-1 bg-transparent text-[11.5px] text-primary outline-none"
          aria-label="Share link"
        />
        <button
          type="button"
          onClick={() => void handleCopy()}
          className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-hairline-strong bg-elevated px-3 text-[11.5px] font-medium text-primary transition-[opacity,transform] duration-150 hover:opacity-90 active:scale-[0.97]"
        >
          {copied ? (
            <Check size={12.5} strokeWidth={2} style={{ color: "var(--success)" }} />
          ) : (
            <Copy size={12.5} strokeWidth={1.7} />
          )}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>

      {result.pickupCode && (
        <div className="flex items-center justify-between rounded-xl border border-hairline bg-surface px-3.5 py-2 text-[11px]">
          <span className="text-muted">Pickup code</span>
          <span className="numeric font-semibold tracking-[.14em] text-primary">
            {result.pickupCode.slice(0, 3)} {result.pickupCode.slice(3)}
          </span>
        </div>
      )}

      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          className="btn-primary h-10 text-[12.5px]"
          onClick={() => {
            if (navigator.share) {
              void navigator.share({
                title: "BlinkDrop encrypted drop",
                url: result.shortUrl,
              });
            } else {
              void handleCopy();
            }
          }}
        >
          <Share2 size={13.5} strokeWidth={1.7} />
          Share
        </button>
        <button
          type="button"
          className="btn-secondary h-10 text-[12.5px]"
          onClick={onReset}
        >
          <Plus size={14} strokeWidth={1.7} />
          New drop
        </button>
      </div>

      <div className="flex items-center justify-between border-t border-hairline pt-3 text-[10px] text-muted">
        <span className="flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-[#10b981]" />
          {securityLabel}
        </span>
        <span className="numeric">{cipherId}.blinkdrop</span>
      </div>
    </motion.div>
  );
}
