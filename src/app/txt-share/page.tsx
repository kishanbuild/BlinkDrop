"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import CodeMirror from "@uiw/react-codemirror";
import { markdown } from "@codemirror/lang-markdown";
import { githubDark } from "@uiw/codemirror-theme-github";
import Confetti from "react-confetti";
import { IconKey, IconLock, IconLockOpen } from "@tabler/icons-react";
import { AnimatedShinyTextDemo } from "@/components/CreatorButton";
import { AppHeader } from "@/components/AppHeader";
import { Dock } from "@/components/Dock";
import { InteractiveHoverButton } from "@/components/ui/hoverbutton";
import { ShareResultModal } from "@/components/ShareResultModal";
import Newsletter from "@/components/Newsletter";
import { uploadAndShare, type ShareUploadOutput } from "@/lib/share";
import { cn } from "@/lib/utils";

export default function TxtSharePage() {
  const [noteContent, setNoteContent] = useState(
    "# Welcome to BlinkDrop\n\nWrite Markdown or plain notes here and generate an instant encrypted share link + QR code."
  );
  const [filename, setFilename] = useState("note.md");
  const [encryptEnabled, setEncryptEnabled] = useState(true);
  const [usePassphrase, setUsePassphrase] = useState(false);
  const [passphrase, setPassphrase] = useState("");
  const [shareResult, setShareResult] = useState<ShareUploadOutput | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);
  const [viewport, setViewport] = useState({ width: 0, height: 0 });

  useEffect(() => {
    const updateSize = () => {
      setViewport({ width: window.innerWidth, height: window.innerHeight });
    };
    updateSize();
    window.addEventListener("resize", updateSize);
    return () => window.removeEventListener("resize", updateSize);
  }, []);

  const handleNoteChange = useCallback((value: string) => {
    setNoteContent(value);
  }, []);

  const handleShare = async () => {
    setLoading(true);
    setError("");
    try {
      if (!noteContent.trim()) {
        throw new Error("Note content cannot be empty.");
      }

      if (encryptEnabled && usePassphrase && passphrase.trim().length < 4) {
        throw new Error("Passphrase must be at least 4 characters long.");
      }

      const safeName = filename.trim() || "note.md";
      const result = await uploadAndShare({
        blob: new Blob([noteContent], { type: "text/markdown;charset=utf-8" }),
        filename: safeName,
        mimeType: "text/markdown",
        encrypt: encryptEnabled,
        passphrase: encryptEnabled && usePassphrase ? passphrase : undefined,
      });

      setShareResult(result);
      setIsModalOpen(true);
      setShowConfetti(true);
      setTimeout(() => setShowConfetti(false), 4500);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to share note. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-black text-white relative overflow-x-hidden flex flex-col pt-5 pb-28">
      {showConfetti && viewport.width > 0 && (
        <div className="fixed inset-0 z-[60] pointer-events-none">
          <Confetti
            width={viewport.width}
            height={viewport.height}
            recycle={false}
            numberOfPieces={180}
          />
        </div>
      )}

      <div className="absolute -top-[30rem] left-1/2 -translate-x-1/2 w-[1000px] h-[1000px] rounded-full bg-gradient-to-br from-blue-400/25 via-purple-400/15 to-transparent blur-[200px] pointer-events-none z-0" />

      <AppHeader subtitle="Markdown Notepad" />

      <main className="relative z-10 container mx-auto px-4 pt-8 flex-1 flex flex-col">
        <div className="w-full max-w-6xl mx-auto bg-neutral-900/90 border border-white/10 rounded-2xl shadow-2xl overflow-hidden flex flex-col">
          <div className="p-3 sm:px-4 bg-neutral-900 flex flex-wrap justify-between items-center border-b border-white/10 gap-3">
            <div className="flex items-center gap-3">
              <div className="flex flex-row gap-x-1.5">
                <div className="size-3 rounded-full bg-red-500" />
                <div className="size-3 rounded-full bg-yellow-500" />
                <div className="size-3 rounded-full bg-green-500" />
              </div>
              <input
                type="text"
                value={filename}
                onChange={(e) => setFilename(e.target.value)}
                aria-label="Note filename"
                className="w-36 rounded-xl border border-white/15 bg-neutral-950 px-3 py-1 text-xs font-mono text-gray-200 outline-none focus:border-blue-400"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setEncryptEnabled((v) => !v)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium border transition-colors",
                  encryptEnabled
                    ? "bg-emerald-500/15 border-emerald-400/40 text-emerald-300"
                    : "bg-neutral-950 border-white/15 text-gray-300"
                )}
              >
                {encryptEnabled ? (
                  <IconLock className="w-3.5 h-3.5" />
                ) : (
                  <IconLockOpen className="w-3.5 h-3.5" />
                )}
                {encryptEnabled ? "E2E Encrypted" : "Public Link"}
              </button>

              {encryptEnabled && (
                <label className="inline-flex items-center gap-1.5 text-xs text-gray-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={usePassphrase}
                    onChange={(e) => setUsePassphrase(e.target.checked)}
                    className="rounded border-white/20 bg-neutral-950"
                  />
                  Passphrase
                </label>
              )}

              {encryptEnabled && usePassphrase && (
                <div className="relative">
                  <IconKey className="w-3.5 h-3.5 text-gray-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    value={passphrase}
                    onChange={(e) => setPassphrase(e.target.value)}
                    placeholder="Passphrase"
                    className="w-36 rounded-xl border border-white/15 bg-neutral-950 pl-8 pr-2.5 py-1.5 text-xs text-white outline-none focus:border-blue-400"
                  />
                </div>
              )}

              <InteractiveHoverButton onClick={handleShare} loading={loading}>
                Share
              </InteractiveHoverButton>
            </div>
          </div>

          <div className="flex-1 overflow-auto">
            <CodeMirror
              value={noteContent}
              height="520px"
              theme={githubDark}
              extensions={[markdown()]}
              onChange={handleNoteChange}
              className="text-sm"
            />
          </div>

          {error && (
            <div className="border-t border-red-500/30 bg-red-950/60 px-4 py-2.5 text-sm text-red-200">
              {error}
            </div>
          )}
        </div>
      </main>

      <Dock />

      <ShareResultModal
        isOpen={isModalOpen && Boolean(shareResult)}
        onClose={() => setIsModalOpen(false)}
        title="Note Shared Successfully!"
        shareUrl={shareResult?.shareUrl || ""}
        rawUrl={shareResult?.rawUrl}
        encrypted={shareResult?.encrypted}
        encryptionMode={shareResult?.encryptionMode}
        warning={shareResult?.shortLinkWarning}
      />

      <div className="hidden sm:block sm:fixed sm:bottom-4 sm:left-4 z-40">
        <Link href="https://github.com/thekishandev" target="_blank" rel="noreferrer">
          <AnimatedShinyTextDemo />
        </Link>
      </div>

      <div className="hidden sm:block sm:fixed sm:bottom-4 sm:right-4 z-40">
        <Newsletter />
      </div>
    </div>
  );
}
