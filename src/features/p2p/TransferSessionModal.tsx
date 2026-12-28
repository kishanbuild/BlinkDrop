"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  AlertTriangle,
  ArrowDownToLine,
  ArrowUpFromLine,
  Check,
  CheckCircle2,
  Copy,
  Minimize2,
  Radio,
  ShieldCheck,
  X,
} from "lucide-react";
import { formatBytes, formatDuration } from "@/lib/share";
import { EASE_OUT_EXPO, SPRING_SMOOTH } from "@/lib/motion";
import type { ActiveTransferSession } from "./useNearby";

export function TransferSessionModal({
  session,
  onDismiss,
}: {
  session: ActiveTransferSession | null;
  onDismiss: () => void;
}) {
  const reduced = useReducedMotion();
  const [minimized, setMinimized] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [copied, setCopied] = useState(false);

  const sessionId = session?.id ?? "";
  const isActive =
    session?.status === "waiting" ||
    session?.status === "connecting" ||
    session?.status === "transferring";

  // Reset minimize state whenever a brand-new transfer session starts.
  useEffect(() => {
    if (!sessionId) return;
    const timer = window.setTimeout(() => {
      setMinimized(false);
      setCopied(false);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [sessionId]);

  // Smooth 1s clock for countdown / elapsed readouts while the modal is active.
  useEffect(() => {
    if (!session || !isActive) return;
    const tick = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(tick);
  }, [session, isActive]);

  if (!session) return null;

  const progress =
    session.status === "complete"
      ? 1
      : session.totalBytes > 0
        ? Math.min(1, session.transferredBytes / session.totalBytes)
        : session.isText && session.status === "transferring"
          ? 0.6
          : 0;
  const percent = Math.round(progress * 100);

  const countdownSeconds =
    session.deadlineAt && (session.status === "waiting" || session.status === "connecting")
      ? Math.max(0, Math.ceil((session.deadlineAt - now) / 1000))
      : null;

  const elapsedSeconds =
    session.elapsedSeconds !== undefined
      ? session.elapsedSeconds
      : Math.max(0, Math.floor((now - session.startedAt) / 1000));

  const etaLabel =
    session.status === "transferring"
      ? session.etaSeconds !== undefined && Number.isFinite(session.etaSeconds)
        ? `${formatDuration(Math.max(1, session.etaSeconds))} left`
        : "Measuring…"
      : countdownSeconds !== null
        ? `${countdownSeconds}s`
        : null;

  const isSend = session.direction === "send";
  const DirectionIcon = isSend ? ArrowUpFromLine : ArrowDownToLine;

  const heading =
    session.status === "waiting"
      ? `Waiting for ${session.peerName}`
      : session.status === "connecting"
        ? `Connecting to ${session.peerName}`
        : session.status === "transferring"
          ? isSend
            ? `Sending to ${session.peerName}`
            : `Receiving from ${session.peerName}`
          : session.status === "complete"
            ? isSend
              ? "Sent successfully"
              : "Received successfully"
            : session.status === "declined"
              ? "Transfer declined"
              : "Transfer interrupted";

  const copyText = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard blocked
    }
  };

  if (minimized && isActive) {
    return (
      <motion.button
        type="button"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        onClick={() => setMinimized(false)}
        className="fixed bottom-20 right-4 z-[85] flex items-center gap-3 rounded-2xl border border-emerald-500/40 bg-elevated/95 px-4 py-2.5 text-left shadow-2xl backdrop-blur-md transition-transform hover:border-emerald-500/60 active:scale-[0.98] md:bottom-6 md:right-6"
      >
        <span className="relative flex h-2.5 w-2.5 shrink-0">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#10b981] opacity-70" />
          <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#10b981]" />
        </span>
        <div>
          <p className="m-0 text-[11.5px] font-medium text-primary">
            {isSend ? "Sending" : "Receiving"} · {session.peerName}
          </p>
          <p className="numeric m-0 text-[10px] text-secondary">
            {session.status === "transferring"
              ? `${percent}%${etaLabel ? ` · ${etaLabel}` : ""}`
              : `${session.status === "waiting" ? "Waiting" : "Connecting"}${countdownSeconds !== null ? ` · ${countdownSeconds}s` : ""}`}
          </p>
        </div>
      </motion.button>
    );
  }

  return (
    <AnimatePresence>
      <motion.div
        key="transfer-session-backdrop"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
        className="fixed inset-0 z-[85] grid place-items-end bg-black/65 backdrop-blur-sm md:place-items-center md:p-5"
        onMouseDown={(event) => {
          if (event.target === event.currentTarget && !isActive) onDismiss();
        }}
      >
        <motion.section
          role="dialog"
          aria-modal="true"
          aria-live="polite"
          aria-label={heading}
          initial={reduced ? { opacity: 1 } : { opacity: 0, y: 24, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={reduced ? { opacity: 0 } : { opacity: 0, y: 18, scale: 0.98 }}
          transition={SPRING_SMOOTH}
          className="relative w-full max-w-md overflow-hidden rounded-t-3xl border border-hairline-strong bg-elevated p-5 shadow-[0_32px_80px_-20px_rgba(0,0,0,0.85)] md:rounded-3xl md:p-6"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-medium text-[#34d399]">
                <ShieldCheck size={11} />
                DTLS {session.peerRoute || "P2P"}
              </span>
              {countdownSeconds !== null && (
                <span className="numeric rounded-full border border-hairline bg-canvas px-2 py-0.5 text-[10px] text-secondary">
                  {countdownSeconds}s left
                </span>
              )}
            </div>

            {isActive ? (
              <button
                type="button"
                onClick={() => setMinimized(true)}
                className="icon-btn h-8 w-8"
                aria-label="Minimize transfer window"
              >
                <Minimize2 size={14} />
              </button>
            ) : (
              <button
                type="button"
                onClick={onDismiss}
                className="icon-btn h-8 w-8"
                aria-label="Close transfer window"
              >
                <X size={15} />
              </button>
            )}
          </div>

          <div className="mt-6 flex flex-col items-center text-center">
            <div className="relative grid h-20 w-20 place-items-center">
              {(session.status === "waiting" || session.status === "connecting") && !reduced && (
                <>
                  <motion.span
                    className="absolute inset-0 rounded-full border border-[#10b981]/40"
                    animate={{ scale: [0.85, 1.38], opacity: [0.65, 0] }}
                    transition={{ duration: 1.9, repeat: Infinity, ease: "easeOut" }}
                  />
                  <motion.span
                    className="absolute inset-0 rounded-full border border-[#10b981]/25"
                    animate={{ scale: [0.85, 1.65], opacity: [0.45, 0] }}
                    transition={{ duration: 1.9, delay: 0.65, repeat: Infinity, ease: "easeOut" }}
                  />
                </>
              )}
              <div
                className={`relative z-10 grid h-16 w-16 place-items-center rounded-2xl border shadow-inner ${
                  session.status === "complete"
                    ? "border-emerald-500/45 bg-emerald-500/12 text-[#34d399]"
                    : session.status === "error" || session.status === "declined"
                      ? "border-red-500/35 bg-red-500/10 text-[#f87171]"
                      : "border-hairline-strong bg-canvas text-primary"
                }`}
              >
                {session.status === "complete" ? (
                  <CheckCircle2 size={28} strokeWidth={1.7} />
                ) : session.status === "error" || session.status === "declined" ? (
                  <AlertTriangle size={26} strokeWidth={1.7} />
                ) : session.status === "connecting" ? (
                  <Radio size={26} strokeWidth={1.7} className="text-[#10b981]" />
                ) : (
                  <DirectionIcon size={25} strokeWidth={1.7} className="text-[#10b981]" />
                )}
              </div>
            </div>

            <h2 className="m-0 mt-5 text-lg font-semibold tracking-[-.025em] text-primary">
              {heading}
            </h2>
            <p className="mb-0 mt-1.5 max-w-xs truncate text-[12px] text-secondary">
              {session.isText
                ? "Clipboard / text snippet"
                : session.fileCount > 1
                  ? `${session.fileName} (+${session.fileCount - 1} more)`
                  : session.fileName}
            </p>
          </div>

          {(session.status === "transferring" || session.status === "complete") && (
            <div className="mt-6 rounded-2xl border border-hairline bg-canvas p-4">
              <div className="flex items-baseline justify-between gap-3">
                <span className="numeric text-2xl font-semibold tracking-[-.03em] text-primary">
                  {session.status === "complete" ? "100%" : `${percent}%`}
                </span>
                <span className="numeric text-[11px] font-medium text-[#34d399]">
                  {session.status === "complete"
                    ? `Done in ${formatDuration(Math.max(1, elapsedSeconds))}`
                    : etaLabel}
                </span>
              </div>

              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-surface">
                <motion.div
                  className="h-full w-full origin-left rounded-full bg-[#10b981]"
                  initial={false}
                  animate={{ scaleX: progress }}
                  transition={{ duration: reduced ? 0 : 0.18, ease: EASE_OUT_EXPO }}
                />
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[10.5px] text-muted">
                <span className="numeric">
                  {session.isText
                    ? formatBytes(session.totalBytes)
                    : `${formatBytes(session.status === "complete" ? session.totalBytes : session.transferredBytes)} / ${formatBytes(session.totalBytes)}`}
                </span>
                <span className="numeric">
                  {session.status === "transferring" && session.speedBps > 0
                    ? `${formatBytes(session.speedBps)}/s`
                    : `${formatDuration(elapsedSeconds)} elapsed`}
                </span>
              </div>
            </div>
          )}

          {(session.status === "waiting" || session.status === "connecting") && (
            <div className="mt-6 rounded-2xl border border-hairline bg-canvas p-4 text-center">
              <p className="numeric m-0 text-3xl font-semibold tracking-[-.03em] text-primary">
                {countdownSeconds !== null ? `${countdownSeconds}s` : `${elapsedSeconds}s`}
              </p>
              <p className="mb-0 mt-1.5 text-[11px] leading-5 text-secondary">
                {session.status === "waiting"
                  ? "Ask the other device to tap Accept on the transfer prompt."
                  : "Negotiating direct peer-to-peer DTLS connection…"}
              </p>
            </div>
          )}

          {session.error && (
            <p
              role="alert"
              className="mb-0 mt-4 rounded-xl border border-red-500/25 bg-red-500/5 p-3 text-[11.5px] leading-5 text-secondary"
            >
              {session.error}
            </p>
          )}

          {isActive && (
            <div className="mt-4 flex items-center gap-2 rounded-xl border border-amber-500/25 bg-amber-500/8 px-3 py-2 text-[10.5px] leading-4 text-secondary">
              <AlertTriangle size={13} className="shrink-0" style={{ color: "var(--warning)" }} />
              <span>Keep this screen open and awake until the transfer completes.</span>
            </div>
          )}

          {session.status === "complete" &&
            session.direction === "receive" &&
            Boolean(session.receivedItems?.length) && (
              <div className="mt-4 max-h-40 space-y-1.5 overflow-auto">
                {session.receivedItems?.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center gap-2.5 rounded-xl border border-hairline bg-canvas px-3 py-2"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="m-0 truncate text-[11px] font-medium text-primary">
                        {item.name}
                      </p>
                      <p className="numeric m-0 text-[9.5px] text-muted">
                        {formatBytes(item.size)}
                      </p>
                    </div>
                    {item.url ? (
                      <a
                        href={item.url}
                        download={item.file?.name || item.name}
                        className="btn-secondary min-h-7 px-2.5 text-[10.5px]"
                      >
                        Save
                      </a>
                    ) : item.text ? (
                      <button
                        type="button"
                        onClick={() => void copyText(item.text || "")}
                        className="btn-secondary min-h-7 px-2.5 text-[10.5px]"
                      >
                        {copied ? <Check size={12} /> : <Copy size={12} />}
                        {copied ? "Copied" : "Copy"}
                      </button>
                    ) : null}
                  </div>
                ))}
              </div>
            )}

          {!isActive && (
            <button type="button" onClick={onDismiss} className="btn-primary mt-5 w-full">
              {session.status === "complete" ? "Done" : "Close"}
            </button>
          )}
        </motion.section>
      </motion.div>
    </AnimatePresence>
  );
}
