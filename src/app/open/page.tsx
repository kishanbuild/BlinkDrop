"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  IconAlertTriangle,
  IconArrowLeft,
  IconCheck,
  IconCopy,
  IconDownload,
  IconFile,
  IconKey,
  IconLock,
  IconShieldCheck,
} from "@tabler/icons-react";
import { AppHeader } from "@/components/AppHeader";
import { Dock } from "@/components/Dock";
import { decryptPayload, inspectEncryptedHeader } from "@/lib/crypto";
import { validateShareTargetUrl } from "@/lib/url-security";

interface DecryptedFileState {
  name: string;
  type: string;
  size: number;
  objectUrl: string;
  textPreview?: string;
  isImage: boolean;
}

function DecryptViewerContent() {
  const searchParams = useSearchParams();
  const srcParam = searchParams.get("src") || "";

  const [status, setStatus] = useState<
    "idle" | "fetching" | "needs_passphrase" | "decrypted" | "error"
  >("idle");
  const [error, setError] = useState<string>("");
  const [cipherBytes, setCipherBytes] = useState<Uint8Array | null>(null);
  const [passphrase, setPassphrase] = useState("");
  const [decrypting, setDecrypting] = useState(false);
  const [decrypted, setDecrypted] = useState<DecryptedFileState | null>(null);
  const [copiedPreview, setCopiedPreview] = useState(false);

  const objectUrlRef = React.useRef<string | null>(null);

  useEffect(() => {
    return () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
      }
    };
  }, []);

  const finishDecryption = useCallback(
    async (
      rawCipher: Uint8Array,
      secret: { key?: string; passphrase?: string }
    ) => {
      setDecrypting(true);
      setError("");
      try {
        const result = await decryptPayload(rawCipher, secret);
        if (objectUrlRef.current) {
          URL.revokeObjectURL(objectUrlRef.current);
        }

        const safeBytes = new Uint8Array(result.bytes);
        const blob = new Blob([safeBytes], {
          type: result.meta.type || "application/octet-stream",
        });
        const objectUrl = URL.createObjectURL(blob);
        objectUrlRef.current = objectUrl;

        const lowerMime = result.meta.type.toLowerCase();
        const isTextLike =
          lowerMime.startsWith("text/") ||
          lowerMime.includes("json") ||
          lowerMime.includes("javascript") ||
          lowerMime.includes("markdown") ||
          /\.(txt|md|json|js|ts|tsx|jsx|py|go|rs|java|cpp|c|php|css|html|yml|yaml|sql|sh)$/i.test(
            result.meta.name
          );

        let textPreview: string | undefined;
        if (isTextLike && result.bytes.length <= 512 * 1024) {
          textPreview = new TextDecoder().decode(result.bytes);
        }

        setDecrypted({
          name: result.meta.name,
          type: result.meta.type,
          size: result.bytes.length,
          objectUrl,
          textPreview,
          isImage: lowerMime.startsWith("image/"),
        });
        setStatus("decrypted");
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to decrypt payload."
        );
        if (!secret.passphrase) {
          setStatus("error");
        }
      } finally {
        setDecrypting(false);
      }
    },
    []
  );

  useEffect(() => {
    if (!srcParam) {
      setStatus("idle");
      return;
    }

    const siteOrigin =
      typeof window !== "undefined" ? window.location.origin : undefined;
    const validation = validateShareTargetUrl(srcParam, {
      siteOrigin,
      supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL?.trim(),
    });

    if (!validation.ok) {
      setStatus("error");
      setError(`Blocked untrusted payload source: ${validation.error}`);
      return;
    }

    const controller = new AbortController();
    setStatus("fetching");
    setError("");

    void (async () => {
      try {
        const res = await fetch(validation.url, { signal: controller.signal });
        if (!res.ok) {
          throw new Error(`Storage server responded with status ${res.status}`);
        }
        const buf = new Uint8Array(await res.arrayBuffer());
        const header = inspectEncryptedHeader(buf);
        setCipherBytes(buf);

        if (header.mode === "passphrase") {
          setStatus("needs_passphrase");
          return;
        }

        const hash =
          typeof window !== "undefined" ? window.location.hash.slice(1) : "";
        const fragmentParams = new URLSearchParams(hash);
        const key = fragmentParams.get("k") || undefined;

        await finishDecryption(buf, { key });
      } catch (err) {
        if (controller.signal.aborted) return;
        setStatus("error");
        setError(
          err instanceof Error
            ? err.message
            : "Could not download or parse encrypted package."
        );
      }
    })();

    return () => controller.abort();
  }, [srcParam, finishDecryption]);

  const handlePassphraseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cipherBytes || !passphrase) return;
    await finishDecryption(cipherBytes, { passphrase });
  };

  const handleCopyPreview = async () => {
    if (!decrypted?.textPreview) return;
    try {
      await navigator.clipboard.writeText(decrypted.textPreview);
      setCopiedPreview(true);
      setTimeout(() => setCopiedPreview(false), 2000);
    } catch {
      setCopiedPreview(false);
    }
  };

  return (
    <main className="relative z-10 container mx-auto px-4 pt-8 pb-32 max-w-4xl">
      <div className="mb-6">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm text-gray-400 hover:text-blue-300 transition-colors"
        >
          <IconArrowLeft className="w-4 h-4" />
          Back to BlinkDrop
        </Link>
      </div>

      <div className="rounded-3xl border border-white/10 bg-neutral-900/75 backdrop-blur-xl p-6 sm:p-8 shadow-2xl">
        {status === "idle" && (
          <div className="text-center py-10 space-y-4">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-500/15 border border-blue-400/30 text-blue-300">
              <IconShieldCheck className="w-7 h-7" />
            </div>
            <h1 className="text-2xl font-bold text-white">
              Zero-Knowledge Decrypt Viewer
            </h1>
            <p className="text-sm sm:text-base text-gray-400 max-w-lg mx-auto">
              Open a BlinkDrop encrypted share link containing a{" "}
              <code className="text-blue-300">#k=...</code> fragment or passphrase-locked
              package to decrypt files directly inside your browser via Web Crypto AES-256-GCM.
            </p>
          </div>
        )}

        {status === "fetching" && (
          <div className="text-center py-12 space-y-3">
            <div className="mx-auto h-10 w-10 animate-spin rounded-full border-2 border-blue-400 border-t-transparent" />
            <p className="text-gray-300 text-sm">
              Downloading & decrypting payload locally in your browser...
            </p>
          </div>
        )}

        {status === "needs_passphrase" && (
          <form onSubmit={handlePassphraseSubmit} className="max-w-md mx-auto py-6 space-y-5">
            <div className="text-center space-y-2">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/15 border border-emerald-400/30 text-emerald-300">
                <IconLock className="w-6 h-6" />
              </div>
              <h1 className="text-xl font-bold text-white">Passphrase Protected Drop</h1>
              <p className="text-xs sm:text-sm text-gray-400">
                Enter the sender&apos;s passphrase to derive the AES-256-GCM key locally.
              </p>
            </div>

            <div>
              <label htmlFor="decrypt-passphrase" className="block text-xs text-gray-400 mb-1.5">
                Passphrase
              </label>
              <div className="relative">
                <IconKey className="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="decrypt-passphrase"
                  type="password"
                  value={passphrase}
                  onChange={(e) => setPassphrase(e.target.value)}
                  placeholder="Enter passphrase"
                  required
                  className="w-full rounded-xl border border-white/15 bg-neutral-950 pl-10 pr-4 py-2.5 text-sm text-white outline-none focus:border-blue-400"
                />
              </div>
            </div>

            {error && (
              <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-200 flex items-center gap-2">
                <IconAlertTriangle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={decrypting || !passphrase}
              className="w-full rounded-xl bg-blue-500 hover:bg-blue-400 text-black font-semibold py-2.5 text-sm transition-colors disabled:opacity-50"
            >
              {decrypting ? "Decrypting..." : "Decrypt & Unlock"}
            </button>
          </form>
        )}

        {status === "error" && (
          <div className="py-8 text-center space-y-4">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-red-500/15 border border-red-400/30 text-red-300">
              <IconAlertTriangle className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-bold text-white">Decryption Failed</h1>
            <p className="text-sm text-red-200 max-w-md mx-auto">{error}</p>
          </div>
        )}

        {status === "decrypted" && decrypted && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-5">
              <div className="flex items-start gap-3 min-w-0">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 border border-emerald-400/30 text-emerald-300">
                  <IconFile className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="inline-flex items-center gap-1.5 text-xs text-emerald-300 mb-1">
                    <IconShieldCheck className="w-3.5 h-3.5" />
                    Decrypted locally with AES-256-GCM
                  </div>
                  <h1 className="text-lg sm:text-xl font-semibold text-white truncate">
                    {decrypted.name}
                  </h1>
                  <p className="text-xs text-gray-400">
                    {decrypted.type} · {(decrypted.size / 1024).toFixed(1)} KB
                  </p>
                </div>
              </div>

              <a
                href={decrypted.objectUrl}
                download={decrypted.name}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-500 hover:bg-blue-400 text-black font-semibold px-4 py-2.5 text-sm transition-colors shrink-0"
              >
                <IconDownload className="w-4 h-4" />
                Download File
              </a>
            </div>

            {decrypted.isImage && (
              <div className="rounded-2xl border border-white/10 bg-neutral-950 p-4 flex justify-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={decrypted.objectUrl}
                  alt={decrypted.name}
                  className="max-h-[480px] rounded-xl object-contain"
                />
              </div>
            )}

            {decrypted.textPreview !== undefined && (
              <div className="rounded-2xl border border-white/10 bg-neutral-950 overflow-hidden">
                <div className="flex items-center justify-between px-4 py-2.5 border-b border-white/10 bg-neutral-900/70">
                  <span className="text-xs font-mono text-gray-400">
                    {decrypted.name}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyPreview}
                    className="inline-flex items-center gap-1.5 text-xs text-blue-300 hover:text-blue-200"
                  >
                    {copiedPreview ? (
                      <>
                        <IconCheck className="w-3.5 h-3.5 text-emerald-400" />
                        Copied
                      </>
                    ) : (
                      <>
                        <IconCopy className="w-3.5 h-3.5" />
                        Copy Text
                      </>
                    )}
                  </button>
                </div>
                <pre className="p-4 text-xs sm:text-sm font-mono text-gray-200 overflow-x-auto max-h-[460px] whitespace-pre-wrap break-words">
                  {decrypted.textPreview}
                </pre>
              </div>
            )}
          </div>
        )}
      </div>
    </main>
  );
}

export default function OpenEncryptedPage() {
  return (
    <div className="min-h-screen bg-black text-white relative overflow-x-hidden pt-5">
      <div className="absolute -top-[30rem] left-1/2 -translate-x-1/2 w-[1000px] h-[1000px] rounded-full bg-gradient-to-br from-blue-400/25 via-purple-400/15 to-transparent blur-[200px] pointer-events-none z-0" />
      <AppHeader subtitle="Encrypted Viewer" />
      <Suspense
        fallback={
          <div className="container mx-auto px-4 py-16 text-center text-gray-400 text-sm">
            Loading decrypt viewer...
          </div>
        }
      >
        <DecryptViewerContent />
      </Suspense>
      <Dock />
    </div>
  );
}
