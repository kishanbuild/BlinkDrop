"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  IconCheck,
  IconCopy,
  IconDownload,
  IconLock,
  IconQrcode,
  IconX,
} from "@tabler/icons-react";
import { QrCodeCard } from "@/components/QrCodeCard";

interface ShareResultModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  shareUrl: string;
  rawUrl?: string;
  encrypted?: boolean;
  encryptionMode?: "key" | "passphrase";
  warning?: string;
}

export function ShareResultModal({
  isOpen,
  onClose,
  title,
  shareUrl,
  rawUrl,
  encrypted = false,
  encryptionMode,
  warning,
}: ShareResultModalProps) {
  const [showQR, setShowQR] = useState(true);
  const [copied, setCopied] = useState(false);

  const displayUrl = shareUrl || rawUrl || "";
  const openHref = rawUrl || shareUrl || "#";

  const copyLink = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!displayUrl) return;
    try {
      await navigator.clipboard.writeText(displayUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            className="bg-neutral-900/95 rounded-2xl p-6 w-full max-w-lg relative shadow-2xl border border-white/15 text-white"
            initial={{ scale: 0.92, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.92, opacity: 0 }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={onClose}
              className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-neutral-800 transition-colors text-gray-400 hover:text-gray-200"
              aria-label="Close modal"
            >
              <IconX className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2.5 mb-2 pr-8">
              <h2 className="text-xl sm:text-2xl font-bold text-blue-400">
                {title}
              </h2>
            </div>

            {encrypted && (
              <div className="mb-4 inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 px-3 py-1 text-xs font-medium text-emerald-300">
                <IconLock className="w-3.5 h-3.5" />
                {encryptionMode === "passphrase"
                  ? "AES-256-GCM Passphrase Locked"
                  : "AES-256-GCM Zero-Knowledge (Key in URL #fragment)"}
              </div>
            )}

            {warning && (
              <p className="mb-3 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
                {warning}
              </p>
            )}

            <div className="space-y-5">
              <div>
                <p className="text-sm text-gray-300 mb-2">Shareable Link</p>
                <div className="flex items-center gap-1.5 bg-neutral-950 border border-white/10 rounded-xl p-2">
                  <input
                    type="text"
                    value={displayUrl}
                    readOnly
                    aria-label="Shareable link"
                    className="bg-transparent text-blue-300 text-sm flex-grow outline-none px-1 min-w-0"
                  />
                  <button
                    type="button"
                    onClick={copyLink}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 hover:bg-neutral-800 rounded-lg transition-colors text-blue-400 text-xs font-medium shrink-0"
                    aria-label="Copy share link"
                  >
                    {copied ? (
                      <>
                        <IconCheck className="w-4 h-4 text-emerald-400" />
                        <span className="text-emerald-300">Copied</span>
                      </>
                    ) : (
                      <>
                        <IconCopy className="w-4 h-4" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowQR((v) => !v);
                    }}
                    className="p-2 hover:bg-neutral-800 rounded-lg transition-colors text-blue-400 shrink-0"
                    aria-label="Toggle QR code"
                  >
                    <IconQrcode className="w-4 h-4" />
                  </button>
                  <a
                    href={openHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-2 hover:bg-neutral-800 rounded-lg transition-colors text-blue-400 shrink-0"
                    aria-label="Open shared item"
                  >
                    <IconDownload className="w-4 h-4" />
                  </a>
                </div>
              </div>

              <AnimatePresence>
                {showQR && displayUrl && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="flex justify-center overflow-hidden pt-1"
                  >
                    <QrCodeCard value={displayUrl} />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
