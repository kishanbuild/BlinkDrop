"use client";
import { useState } from "react";
import { useApp } from "@/components/providers";
import { defaultDropOptions, sealAndUpload, type DropOptions, type SealedDrop } from "@/features/vault/uploader";
import { formatDuration, formatBytes } from "@/lib/share";
import { generateShortId } from "@/lib/url-security";

export function useStudioShare() {
  const [options, setOptions] = useState<DropOptions>(defaultDropOptions);
  const [result, setResult] = useState<SealedDrop | null>(null); const [busy, setBusy] = useState(false); const [error, setError] = useState("");
  const { upsertTransfer, toast } = useApp();
  const share = async (bytes: Uint8Array, name: string, type: string) => {
    if (busy || !bytes.byteLength) return;
    if (options.passphraseEnabled && options.passphrase.length < 8) { setError("Use at least 8 characters for the passphrase."); return; }
    setBusy(true); setError(""); setResult(null); const started = performance.now(); const id = generateShortId(12);
    try {
      const drop = await sealAndUpload(bytes, name, type, options, (telemetry) => upsertTransfer({ id, name, size: bytes.byteLength, kind: "vault", status: "active", progress: telemetry.progress, speed: telemetry.speed, eta: telemetry.eta, createdAt: Date.now(), detail: telemetry.stage }));
      setResult(drop); const elapsed = (performance.now() - started) / 1000;
      upsertTransfer({ id, name, size: bytes.byteLength, kind: "vault", status: "complete", progress: 1, createdAt: Date.now(), detail: `${formatBytes(bytes.byteLength)} sealed in ${formatDuration(elapsed)}`, shortUrl: drop.shortUrl, dropId: drop.id, deleteToken: drop.deleteToken });
      toast({ title: "Sealed & ready", description: `Expires in ${options.ttl}${drop.shortUrl.includes("#k=") ? " · Key in #fragment" : ""}`, tone: "success" });
    } catch (caught) { const message = caught instanceof Error ? caught.message : "Could not create drop."; setError(message); upsertTransfer({ id, name, size: bytes.byteLength, kind: "vault", status: "error", progress: 0, createdAt: Date.now(), detail: message }); }
    finally { setBusy(false); }
  };
  return { options, setOptions, result, busy, error, share, clearResult: () => setResult(null) };
}
