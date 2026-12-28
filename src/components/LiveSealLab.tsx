"use client";
import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { CheckCircle2, LockKeyhole, RotateCcw, ShieldAlert, Unlock } from "lucide-react";
import { EnvelopeDiagram } from "@/components/visuals/EnvelopeDiagram";
import { decryptPayload, encryptPayload } from "@/lib/crypto";

const PRESETS = [
  { label: "API secret", filename: "prod.env", text: "STRIPE_SECRET_KEY=sk_live_example_only\nREDIS_URL=rediss://cache.internal:6379" },
  { label: "Release note", filename: "notes.md", text: "## v2.4.0\nShipped direct WebRTC folder transfers and BLKD v1 sealing." },
  { label: "JSON config", filename: "config.json", text: '{\n  "ttl": "24h",\n  "burnAfterView": true\n}' },
];

type LabStatus =
  | { kind: "idle" }
  | { kind: "sealed"; ms: number; tampered: boolean }
  | { kind: "verified"; ms: number; text: string; name: string }
  | { kind: "failed"; message: string };

function toHexPreview(bytes: Uint8Array, limit = 28): string {
  const slice = bytes.slice(0, Math.min(limit, bytes.length));
  return Array.from(slice, (b) => b.toString(16).padStart(2, "0").toUpperCase()).join(" ") + (bytes.length > limit ? " …" : "");
}

export function LiveSealLab() {
  const reduced = useReducedMotion();
  const [presetIdx, setPresetIdx] = useState(0);
  const [filename, setFilename] = useState(PRESETS[0]!.filename);
  const [plaintext, setPlaintext] = useState(PRESETS[0]!.text);
  const [sealedBytes, setSealedBytes] = useState<Uint8Array | null>(null);
  const [shareKey, setShareKey] = useState<string>("");
  const [tampered, setTampered] = useState(false);
  const [status, setStatus] = useState<LabStatus>({ kind: "idle" });
  const [busy, setBusy] = useState(false);

  const selectPreset = (idx: number) => {
    const preset = PRESETS[idx];
    if (!preset) return;
    setPresetIdx(idx);
    setFilename(preset.filename);
    setPlaintext(preset.text);
    setSealedBytes(null);
    setShareKey("");
    setTampered(false);
    setStatus({ kind: "idle" });
  };

  const handleSeal = async () => {
    if (!plaintext.trim() || busy) return;
    setBusy(true);
    try {
      const start = performance.now();
      const input = new TextEncoder().encode(plaintext);
      const result = await encryptPayload(input, { name: filename || "note.txt", type: "text/plain" });
      const ms = Math.max(0.2, performance.now() - start);
      setSealedBytes(result.encryptedBytes);
      setShareKey(result.shareKey ?? "");
      setTampered(false);
      setStatus({ kind: "sealed", ms, tampered: false });
    } catch (err) {
      setStatus({ kind: "failed", message: err instanceof Error ? err.message : "Web Crypto encryption failed." });
    } finally {
      setBusy(false);
    }
  };

  const handleFlipByte = () => {
    if (!sealedBytes) return;
    const mutated = new Uint8Array(sealedBytes);
    const target = Math.min(mutated.length - 1, 35);
    mutated[target] = (mutated[target] ?? 0) ^ 0x01;
    setSealedBytes(mutated);
    setTampered(true);
    setStatus({ kind: "sealed", ms: 0, tampered: true });
  };

  const handleDecrypt = async () => {
    if (!sealedBytes || !shareKey || busy) return;
    setBusy(true);
    try {
      const start = performance.now();
      const out = await decryptPayload(sealedBytes, { key: shareKey });
      const ms = Math.max(0.2, performance.now() - start);
      setStatus({
        kind: "verified",
        ms,
        name: out.meta.name,
        text: new TextDecoder().decode(out.bytes),
      });
    } catch (err) {
      setStatus({
        kind: "failed",
        message: err instanceof Error ? err.message : "AES-GCM authentication failed.",
      });
    } finally {
      setBusy(false);
    }
  };

  const handleReset = () => {
    setSealedBytes(null);
    setShareKey("");
    setTampered(false);
    setStatus({ kind: "idle" });
  };

  return (
    <section className="border-t border-hairline px-5 py-24 md:px-8">
      <div className="mx-auto max-w-6xl">
        <div className="mb-10 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <span className="mb-3 flex items-center gap-2 text-[11px] font-medium text-[#10b981]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#10b981]" />
              Live Web Crypto playground
            </span>
            <h2 className="m-0 max-w-xl text-balance text-3xl font-medium tracking-[-.042em] md:text-4xl">
              Test real AES-256-GCM right here.
            </h2>
            <p className="mb-0 mt-3 max-w-lg text-pretty text-[13px] leading-6 text-secondary">
              Runs your browser&apos;s Web Crypto API directly with BlinkDrop&apos;s BLKD v1 envelope.
              Nothing in this lab leaves your tab.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {PRESETS.map((preset, idx) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => selectPreset(idx)}
                className={`rounded-lg border px-3 py-1.5 text-[11px] font-medium transition-[background-color,border-color,color,transform] duration-150 ease-[var(--ease-out)] active:scale-[0.97] ${
                  presetIdx === idx
                    ? "border-hairline-strong bg-elevated text-primary"
                    : "border-hairline bg-surface text-muted hover:text-secondary"
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <div className={`grid gap-3 rounded-2xl border p-2 transition-colors duration-300 lg:grid-cols-[0.95fr_1.05fr] ${status.kind === "verified" ? "border-emerald-500/40 bg-emerald-500/[0.03] shadow-[0_0_48px_-20px_rgba(16,185,129,.35)]" : status.kind === "failed" ? "border-red-500/40 bg-red-500/[0.03]" : "border-hairline bg-surface/60"}`}>
          {/* Plaintext input panel */}
          <div className="flex flex-col rounded-xl border border-hairline bg-surface p-5">
            <div className="flex items-center justify-between gap-3">
              <label htmlFor="lab-filename" className="text-[12px] font-medium text-primary">
                Plaintext input
              </label>
              <input
                id="lab-filename"
                value={filename}
                onChange={(e) => {
                  setFilename(e.target.value);
                  setStatus({ kind: "idle" });
                }}
                aria-label="Sample filename"
                className="numeric w-36 rounded-md border border-hairline bg-canvas px-2.5 py-1 text-right text-[11px] text-secondary outline-none transition-colors focus:border-hairline-strong focus:text-primary"
              />
            </div>

            <textarea
              value={plaintext}
              onChange={(e) => {
                setPlaintext(e.target.value);
                if (sealedBytes) setStatus({ kind: "idle" });
              }}
              aria-label="Sample plaintext to encrypt locally"
              rows={5}
              className="input-well numeric mt-3 flex-1 resize-none leading-6"
              placeholder="Type anything to seal in your browser…"
            />

            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" onClick={() => void handleSeal()} disabled={busy || !plaintext.trim()} className="btn-primary">
                <LockKeyhole size={14} strokeWidth={1.6} />
                {sealedBytes ? "Re-seal with new IV" : "Seal locally"}
              </button>
              {sealedBytes && (
                <>
                  <button type="button" onClick={() => void handleDecrypt()} disabled={busy} className="btn-secondary">
                    <Unlock size={14} strokeWidth={1.6} />
                    Verify &amp; decrypt
                  </button>
                  <button
                    type="button"
                    onClick={handleFlipByte}
                    disabled={busy || tampered}
                    className="btn-secondary text-[12px]"
                    title="Corrupt one ciphertext byte in memory to test AES-GCM tag verification"
                  >
                    <ShieldAlert size={14} strokeWidth={1.6} style={{ color: tampered ? "var(--danger)" : "var(--warning)" }} />
                    {tampered ? "Byte flipped" : "Flip 1 byte"}
                  </button>
                  <button type="button" onClick={handleReset} className="icon-btn" aria-label="Reset encryption lab">
                    <RotateCcw size={14} strokeWidth={1.6} />
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Live envelope & verification output */}
          <div className="flex flex-col justify-between rounded-xl border border-hairline bg-surface p-5">
            <EnvelopeDiagram expanded activeStep={sealedBytes ? 5 : -1} bytes={sealedBytes ?? undefined} />

            <div className="mt-2 space-y-2.5 border-t border-hairline pt-4">
              {!sealedBytes ? (
                <p className="m-0 text-[12px] text-muted">
                  Click <strong className="text-secondary">Seal locally</strong> to generate a real 256-bit key,
                  96-bit IV, and authenticated BLKD v1 payload in memory.
                </p>
              ) : (
                <>
                  <div className="rounded-lg border border-hairline bg-canvas p-3">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="text-muted">Server-visible ciphertext</span>
                      <span className="numeric text-muted">{sealedBytes.length} bytes</span>
                    </div>
                    <p className="numeric mb-0 mt-1.5 break-all text-[10.5px] leading-5 text-secondary">
                      {toHexPreview(sealedBytes, 24)}
                    </p>
                  </div>
                  <div className="rounded-lg border border-hairline bg-canvas p-3">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="text-muted">Browser-only URL fragment</span>
                      <span className="numeric" style={{ color: "var(--success)" }}>never sent</span>
                    </div>
                    <p className="numeric mb-0 mt-1.5 truncate text-[10.5px] text-primary">
                      /open#k={shareKey}
                    </p>
                  </div>
                </>
              )}

              <AnimatePresence mode="wait">
                {status.kind === "sealed" && (
                  <motion.p
                    key={`sealed-${status.tampered}`}
                    initial={reduced ? { opacity: 1 } : { opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.16 }}
                    className="m-0 flex items-center gap-2 text-[12px]"
                    style={{ color: status.tampered ? "var(--warning)" : "var(--success)" }}
                  >
                    {status.tampered ? (
                      <>
                        <ShieldAlert size={14} />
                        Ciphertext mutated by 1 byte. Click Verify &amp; decrypt to watch AES-GCM reject it.
                      </>
                    ) : (
                      <>
                        <LockKeyhole size={14} />
                        Sealed in {status.ms.toFixed(1)} ms. Filename &amp; bytes are encrypted together.
                      </>
                    )}
                  </motion.p>
                )}

                {status.kind === "verified" && (
                  <motion.div
                    key="verified"
                    initial={reduced ? { opacity: 1 } : { opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.16 }}
                    className="rounded-lg border border-emerald-500/25 bg-emerald-500/5 p-3"
                  >
                    <p className="m-0 flex items-center gap-2 text-[12px] font-medium" style={{ color: "var(--success)" }}>
                      <CheckCircle2 size={14} />
                      Auth tag verified in {status.ms.toFixed(1)} ms · restored {status.name}
                    </p>
                    <pre className="numeric mb-0 mt-2 overflow-x-auto text-[11px] leading-5 text-secondary">
                      {status.text}
                    </pre>
                  </motion.div>
                )}

                {status.kind === "failed" && (
                  <motion.div
                    key="failed"
                    initial={reduced ? { opacity: 1 } : { opacity: 0, x: -4 }}
                    animate={reduced ? { opacity: 1 } : { opacity: 1, x: [0, -5, 5, -3, 2, 0] }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: reduced ? 0 : 0.3 }}
                    className="rounded-lg border border-red-500/25 bg-red-500/5 p-3"
                  >
                    <p className="m-0 flex items-center gap-2 text-[12px] font-medium" style={{ color: "var(--danger)" }}>
                      <ShieldAlert size={14} />
                      Rejected: {status.message}
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
