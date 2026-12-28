"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { X } from "lucide-react";
import { BlinkDropMark } from "@/components/visuals/BlinkDropMark";
import { SPRING_SMOOTH } from "@/lib/motion";

export function InstallBanner({
  open,
  onInstall,
  onDismiss,
}: {
  open: boolean;
  onInstall: () => void;
  onDismiss: () => void;
}) {
  const reducedMotion = useReducedMotion();

  return (
    <AnimatePresence>
      {open && (
        <motion.aside
          role="region"
          aria-label="Install BlinkDrop app"
          initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.98 }}
          transition={reducedMotion ? { duration: 0.14 } : SPRING_SMOOTH}
          className="fixed inset-x-3 bottom-[calc(70px+env(safe-area-inset-bottom))] z-50 flex items-center gap-3 rounded-2xl border border-hairline-strong bg-surface/92 p-3 shadow-[0_20px_50px_-18px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-xl md:bottom-5 md:left-auto md:right-5 md:w-[376px]"
        >
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-hairline bg-canvas">
            <BlinkDropMark size={22} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="m-0 text-[12.5px] font-semibold tracking-[-.015em] text-primary">
              Install BlinkDrop
            </p>
            <p className="mb-0 mt-0.5 text-[11px] leading-4 text-muted">
              Instant drops &amp; offline decryptor from your home screen.
            </p>
          </div>
          <button
            type="button"
            onClick={onInstall}
            className="btn-primary h-8 min-h-0 shrink-0 rounded-lg px-3 text-[11.5px]"
          >
            Install
          </button>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss install notification"
            className="icon-btn -mr-1 h-7 w-7 shrink-0 text-muted hover:text-primary"
          >
            <X size={14} />
          </button>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}

export function IosInstallModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[80] grid place-items-end bg-black/50 p-0 backdrop-blur-sm md:place-items-center md:p-5"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) onClose();
          }}
        >
          <motion.section
            role="dialog"
            aria-modal="true"
            aria-label="Install BlinkDrop"
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={0.18}
            onDragEnd={(_, info) => {
              if (info.offset.y > 110 || info.velocity.y > 700) onClose();
            }}
            initial={{ opacity: 0, y: 30, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.98 }}
            transition={SPRING_SMOOTH}
            className="w-full max-w-md rounded-t-2xl border border-hairline bg-elevated p-5 md:rounded-2xl"
          >
            <div className="mb-5 flex items-center justify-between">
              <h2 className="m-0 text-base font-medium tracking-tight">Install BlinkDrop</h2>
              <button
                type="button"
                onClick={onClose}
                className="icon-btn"
                aria-label="Close dialog"
              >
                <X size={16} />
              </button>
            </div>
            <div className="space-y-4 text-[13px] leading-relaxed text-secondary">
              <p>
                If your browser did not show an install prompt, add the app from its share menu.
              </p>
              <ol className="space-y-3">
                <li className="flex gap-3">
                  <span className="numeric text-primary">01</span>
                  <span>
                    Tap <strong className="text-primary">Share</strong> in Safari or your browser
                    menu.
                  </span>
                </li>
                <li className="flex gap-3">
                  <span className="numeric text-primary">02</span>
                  <span>
                    Choose <strong className="text-primary">Add to Home Screen</strong>, then tap
                    Add.
                  </span>
                </li>
              </ol>
              <p className="text-[11px] text-muted">
                The standalone app includes the offline decryptor and Nearby workspace.
                Cross-device signaling still requires connectivity.
              </p>
            </div>
          </motion.section>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
