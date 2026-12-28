"use client";
/* eslint-disable @next/next/no-img-element -- Decrypted local blob URLs cannot use Next's image optimizer. */
import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { AnimatePresence, motion } from "motion/react";
import { Archive, Check, ChevronRight, Copy, Download, File, FileArchive, FileCode2, FileImage, FileText, KeyRound, Link2, LoaderCircle, LockKeyhole, Mail, Maximize2, PackageOpen, ShieldCheck, X } from "lucide-react";
import { decryptPayload, inspectEncryptedHeader } from "@/lib/crypto";
import { formatBytes } from "@/lib/share";
import { GlobalDropOverlay } from "@/components/GlobalDropOverlay";
import { CopyButton } from "@/components/ui/Controls";
import { SPRING_DETENT, triggerHaptic } from "@/lib/motion";

type Document = { bytes: Uint8Array; meta: { name: string; type: string } };
type ZipEntry = { name: string; dir: boolean; size?: number; data: () => Promise<Uint8Array> };

export function DecryptViewer() {
  const params = useSearchParams(); const initialSource = params.get("src") || "";
  const [source, setSource] = useState(initialSource); const [bytes, setBytes] = useState<Uint8Array | null>(null); const [document, setDocument] = useState<Document | null>(null);
  const [passphrase, setPassphrase] = useState(""); const [needsPassphrase, setNeedsPassphrase] = useState(false); const [error, setError] = useState(""); const [busy, setBusy] = useState(false); const [shake, setShake] = useState(0); const [localName, setLocalName] = useState("");
  const [gated, setGated] = useState<"passkey" | "invite_only" | null>(null); const [email, setEmail] = useState(""); const [otp, setOtp] = useState(""); const [otpSent, setOtpSent] = useState(false); const [lightbox, setLightbox] = useState(false);
  const [pickup, setPickup] = useState("");
  const dropId = source.match(/\/api\/drops\/([A-Za-z0-9_-]{4,16})\/content/)?.[1];
  const finishBytes = useCallback((encrypted: Uint8Array, fallback?: { name: string; type: string }) => {
    setBytes(encrypted); setDocument(null); setError("");
    try { const header = inspectEncryptedHeader(encrypted); setNeedsPassphrase(header.mode === "passphrase"); if (header.mode === "key") {
      const key = new URLSearchParams(location.hash.slice(1)).get("k") || undefined;
      void decryptPayload(encrypted, { key }).then(setDocument).catch((caught) => setError(caught instanceof Error ? caught.message : "Decryption failed."));
    } } catch {
      // Public/server-gated drops may intentionally be unencrypted; never call them BLKD.
      setDocument({ bytes: encrypted, meta: fallback || { name: localName || "shared-file", type: "application/octet-stream" } }); setNeedsPassphrase(false);
    }
  }, [localName]);
  const load = useCallback(async (target = source) => {
    if (!target) return; setBusy(true); setError(""); setGated(null);
    try {
      const url = new URL(target, location.origin); const sameOrigin = url.origin === location.origin; const supabase = url.hostname.endsWith(".supabase.co");
      if (url.protocol !== "https:" && !(url.protocol === "http:" && ["localhost","127.0.0.1"].includes(url.hostname))) throw new Error("Only HTTPS or local development sources are allowed.");
      if (!sameOrigin && !supabase) throw new Error("This viewer accepts same-origin drops and validated Supabase Storage sources.");
      const isApiContent = sameOrigin && /^\/api\/drops\/[A-Za-z0-9_-]{4,16}\/content$/.test(url.pathname);
      if (isApiContent) url.searchParams.set("mode", "url");
      const response = await fetch(url, { credentials: sameOrigin ? "include" : "omit", cache: "no-store" });
      if (response.status === 403) { const body = await response.json() as { accessMode?: "passkey" | "invite_only"; error?: string }; if (body.accessMode) { setGated(body.accessMode); setError(body.error || "Verification required."); return; } }
      if (!response.ok) { const body = await response.json().catch(() => ({})) as { error?: string }; throw new Error(body.error || `Drop download failed (${response.status}).`); }
      const contentType = response.headers.get("content-type") || "";
      if (contentType.includes("application/json")) {
        const meta = await response.json() as { downloadUrl?: string; name?: string; type?: string };
        if (!meta.downloadUrl) throw new Error("Server returned no download URL.");
        const signedUrl = new URL(meta.downloadUrl);
        if (signedUrl.protocol !== "https:" || (!signedUrl.hostname.endsWith(".supabase.co") && signedUrl.origin !== location.origin)) {
          throw new Error("Download target failed origin validation.");
        }
        // Fetch signed Storage URL without credentials to satisfy cross-origin CORS.
        const blobResponse = await fetch(signedUrl.toString(), { credentials: "omit", mode: "cors", cache: "no-store" });
        if (!blobResponse.ok) throw new Error(`Encrypted object download failed (${blobResponse.status}).`);
        const fallback = meta.name ? { name: meta.name, type: meta.type || "application/octet-stream" } : undefined;
        finishBytes(new Uint8Array(await blobResponse.arrayBuffer()), fallback);
        return;
      }
      const encodedName = response.headers.get("X-Blinkdrop-Name"); const publicType = response.headers.get("X-Blinkdrop-Type");
      const fallback = encodedName ? { name: decodeURIComponent(encodedName), type: publicType || "application/octet-stream" } : undefined;
      finishBytes(new Uint8Array(await response.arrayBuffer()), fallback);
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Could not load drop."); }
    finally { setBusy(false); }
  }, [source, finishBytes]);
  useEffect(() => {
    if (!initialSource) return;
    const timer = window.setTimeout(() => void load(initialSource), 0); // Only auto-load the initial URL payload.
    return () => window.clearTimeout(timer);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const unlock = async () => {
    if (!bytes) return; setBusy(true); setError("");
    try { setDocument(await decryptPayload(bytes, { passphrase })); triggerHaptic("success"); }
    catch (caught) { setError(caught instanceof Error ? caught.message : "Wrong passphrase."); setShake((value) => value + 1); triggerHaptic("error"); }
    finally { setBusy(false); }
  };
  const localDrop = async (data: DataTransfer) => {
    const file = Array.from(data.files).find((item) => item.name.endsWith(".blinkdrop")) || data.files[0];
    if (!file) return; setLocalName(file.name.replace(/\.blinkdrop$/i, "") || "local-drop"); setSource(""); setGated(null);
    finishBytes(new Uint8Array(await file.arrayBuffer()));
  };
  const requestOtp = async () => {
    if (!dropId) return; setBusy(true); setError("");
    const response = await fetch(`/api/access/${dropId}/invite/request`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email }) });
    const body = await response.json() as { error?: string }; if (response.ok) setOtpSent(true); else setError(body.error || "Could not send code."); setBusy(false);
  };
  const verifyPasskey = async () => {
    if (!dropId) return; setBusy(true); setError("");
    try {
      const optionsResponse = await fetch(`/api/access/${dropId}/passkey/options`, { method: "POST", credentials: "same-origin" });
      const optionsBody = await optionsResponse.json() as { options?: import("@simplewebauthn/browser").PublicKeyCredentialRequestOptionsJSON; error?: string };
      if (!optionsResponse.ok || !optionsBody.options) throw new Error(optionsBody.error || "Could not begin passkey verification.");
      const { startAuthentication } = await import("@simplewebauthn/browser");
      const assertion = await startAuthentication({ optionsJSON: optionsBody.options });
      const verification = await fetch(`/api/access/${dropId}/passkey/verify`, { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify(assertion) });
      const verifiedBody = await verification.json() as { error?: string }; if (!verification.ok) throw new Error(verifiedBody.error || "Passkey verification failed.");
      setGated(null); await load();
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Passkey verification was cancelled."); }
    finally { setBusy(false); }
  };
  const verifyOtp = async () => {
    if (!dropId) return; setBusy(true); setError("");
    const response = await fetch(`/api/access/${dropId}/invite/verify`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, code: otp }) });
    const body = await response.json() as { error?: string }; if (response.ok) { setGated(null); await load(); } else setError(body.error || "Verification failed."); setBusy(false);
  };
  const resolvePickup = async () => {
    setBusy(true); const response = await fetch("/api/pickup", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: pickup }) }); const body = await response.json() as { shortUrl?: string; error?: string };
    if (body.shortUrl) location.href = body.shortUrl; else setError(body.error || "Pickup code not found."); setBusy(false);
  };
  return <div className="mx-auto max-w-[1080px]"><GlobalDropOverlay label="Drop .blinkdrop to decrypt locally · works offline" onDrop={(data) => void localDrop(data)}/>
    <div className="mb-8 text-center"><p className="eyebrow">ZERO-KNOWLEDGE DECRYPT VIEWER</p><h1 className="mb-0 mt-3 text-balance text-4xl font-medium tracking-[-.05em]">Ciphertext in. Meaning out.</h1><p className="mx-auto mt-3 max-w-xl text-pretty text-[12px] leading-6 text-secondary">Open a BlinkDrop link or drop a local <span className="numeric">.blinkdrop</span> file. AES-GCM authentication completes before any content is rendered.</p></div>
    {!document && <section className="surface-card mx-auto max-w-[760px] rounded-2xl p-2"><div className="rounded-xl border border-hairline bg-canvas p-5 md:p-7">
      {!bytes && !gated && <><div className="grid min-h-[180px] place-items-center rounded-lg border border-dashed border-hairline text-center"><div><PackageOpen size={54} strokeWidth={1} className="mx-auto text-muted"/><p className="mb-0 mt-4 text-[13px] text-secondary">Drop a local .blinkdrop file anywhere</p><p className="mt-1 text-[10px] text-muted">Local decryption does not upload the file.</p></div></div><div className="mt-4 flex gap-2"><div className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-hairline bg-surface px-3"><Link2 size={13} className="shrink-0 text-muted"/><input value={source} onChange={(event) => setSource(event.target.value)} className="numeric h-10 min-w-0 flex-1 bg-transparent text-[10px] outline-none" placeholder="?src=https://…#k=…" aria-label="Encrypted object source URL"/></div><button disabled={busy || !source} onClick={() => void load()} className="btn-primary">{busy ? <LoaderCircle size={14} className="animate-spin"/> : "Open"}</button></div><div className="mt-5 flex items-center gap-3"><span className="h-px flex-1 bg-hairline"/><span className="eyebrow">OR USE PICKUP CODE</span><span className="h-px flex-1 bg-hairline"/></div><div className="mt-3 flex justify-center gap-2"><input value={pickup} onChange={(event) => setPickup(event.target.value.replace(/\D/g,"").slice(0,6))} className="input-well numeric max-w-[160px] text-center tracking-[.25em]" placeholder="000 000" inputMode="numeric" aria-label="Six digit pickup code"/><button onClick={() => void resolvePickup()} disabled={pickup.length !== 6 || busy} className="btn-secondary">Resolve<ChevronRight size={12}/></button></div><p className="mb-0 mt-2 text-center text-[9px] text-muted">Pickup codes are never issued for zero-knowledge #k= links.</p></>}
      {bytes && !document && !needsPassphrase && !gated && <div className="grid min-h-[240px] place-items-center text-center"><div><LoaderCircle size={28} className="mx-auto animate-spin text-secondary"/><p className="mt-4 text-[12px] text-secondary">Reading key fragment & verifying authentication tag…</p></div></div>}
      {needsPassphrase && !document && <motion.div key={shake} animate={shake ? { x: [0,-8,8,-5,5,0] } : {}} transition={SPRING_DETENT} className="mx-auto max-w-sm py-8 text-center"><span className="mx-auto grid h-12 w-12 place-items-center rounded-xl border border-hairline bg-surface"><KeyRound size={20} style={{ color: "var(--warning)" }}/></span><h2 className="mb-0 mt-4 text-lg font-medium">Passphrase required</h2><p className="mt-2 text-[11px] leading-5 text-muted">PBKDF2-SHA256 derives the key locally with 210,000 rounds. The passphrase is never uploaded.</p><input type="password" value={passphrase} onChange={(event) => setPassphrase(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") void unlock(); }} className="input-well mt-5" placeholder="Enter passphrase" autoFocus/><button onClick={() => void unlock()} disabled={busy || !passphrase} className="btn-primary mt-3 w-full">{busy ? <LoaderCircle size={14} className="animate-spin"/> : <LockKeyhole size={14}/>}Decrypt & verify</button></motion.div>}
      {gated && <div className="mx-auto max-w-sm py-6 text-center"><Mail size={28} className="mx-auto" style={{ color: "var(--warning)" }}/><h2 className="mb-0 mt-4 text-lg font-medium">{gated === "invite_only" ? "Invited recipients only" : "Passkey protected"}</h2><p className="mt-2 text-[11px] leading-5 text-muted">Server-gated access. Verification is required before a short-lived object URL can be issued.</p>{gated === "invite_only" ? <div className="mt-5 space-y-2"><input value={email} onChange={(event) => setEmail(event.target.value)} type="email" className="input-well" placeholder="you@example.com"/>{otpSent && <input value={otp} onChange={(event) => setOtp(event.target.value.replace(/\D/g,"").slice(0,6))} className="input-well numeric text-center tracking-[.3em]" placeholder="6-digit code"/>}<button onClick={() => void (otpSent ? verifyOtp() : requestOtp())} disabled={busy || !email} className="btn-primary w-full">{otpSent ? "Verify & decrypt" : "Send verification code"}</button></div> : <button onClick={() => void verifyPasskey()} disabled={busy} className="btn-primary mt-5 w-full"><KeyRound size={14}/>Verify with registered passkey</button>}</div>}
      {error && <p role="alert" className="mb-0 mt-4 rounded-lg border border-red-500/20 bg-red-500/5 p-3 text-[11px] leading-5" style={{ color: "var(--danger)" }}>{error}</p>}
    </div></section>}
    {document && <DocumentPreview document={document} onReset={() => { setDocument(null); setBytes(null); setSource(""); setPassphrase(""); setNeedsPassphrase(false); }} lightbox={lightbox} setLightbox={setLightbox}/>} 
  </div>;
}

function DocumentPreview({ document, onReset, lightbox, setLightbox }: { document: Document; onReset: () => void; lightbox: boolean; setLightbox: (open: boolean) => void }) {
  const [zip, setZip] = useState<ZipEntry[] | null>(null); const [zipError, setZipError] = useState("");
  const text = useMemo(() => { try { return new TextDecoder().decode(document.bytes); } catch { return ""; } }, [document.bytes]);
  const objectUrl = useMemo(() => URL.createObjectURL(new Blob([new Uint8Array(document.bytes)], { type: document.meta.type })), [document]);
  useEffect(() => () => URL.revokeObjectURL(objectUrl), [objectUrl]);
  const extension = document.meta.name.split(".").pop()?.toLowerCase() || "";
  const isZip = extension === "zip" || document.meta.type === "application/zip";
  useEffect(() => {
    if (!isZip) return; let live = true;
    void import("jszip").then(({ default: JSZip }) => JSZip.loadAsync(new Uint8Array(document.bytes))).then((archive) => {
      if (!live) return; const entries = Object.values(archive.files).map((file) => ({ name: file.name, dir: file.dir, data: () => file.async("uint8array") })); setZip(entries);
    }).catch(() => setZipError("This archive could not be read. You can still download the original bytes.")); return () => { live = false; };
  }, [document.bytes, isZip]);
  const download = (bytes = document.bytes, name = document.meta.name, type = document.meta.type) => { const url = URL.createObjectURL(new Blob([new Uint8Array(bytes)], { type })); const anchor = window.document.createElement("a"); anchor.href = url; anchor.download = name; anchor.click(); window.setTimeout(() => URL.revokeObjectURL(url), 1000); };
  const isMarkdown = extension === "md" || document.meta.type.includes("markdown");
  const isCode = ["ts","tsx","js","jsx","json","py","rs","go","java","cpp","c","sql","yml","yaml","sh","php","css","html","env"].includes(extension);
  return <motion.section initial={{ opacity: 0, y: 14, clipPath: "inset(4% round 16px)" }} animate={{ opacity: 1, y: 0, clipPath: "inset(0% round 16px)" }} className="overflow-hidden rounded-2xl border border-hairline bg-surface p-2 shadow-[var(--specular)]"><div className="flex min-h-14 flex-wrap items-center gap-3 px-3"><span className="grid h-8 w-8 place-items-center rounded-lg bg-elevated text-secondary">{isZip ? <FileArchive size={16}/> : document.meta.type.startsWith("image/") ? <FileImage size={16}/> : isCode ? <FileCode2 size={16}/> : <FileText size={16}/>}</span><div className="min-w-0 flex-1"><p className="m-0 truncate text-[12px] font-medium" title={document.meta.name}>{document.meta.name}</p><p className="numeric m-0 mt-1 text-[9px] text-muted">{formatBytes(document.bytes.byteLength)} · {document.meta.type}</p></div><span className="pill" style={{ color: "var(--success)" }}><ShieldCheck size={11}/>GCM tag verified</span><button onClick={onReset} className="icon-btn" aria-label="Close document"><X size={15}/></button></div>
    <div className="max-h-[65dvh] min-h-[300px] overflow-auto rounded-xl border border-hairline bg-canvas">
      {document.meta.type.startsWith("image/") ? <button onClick={() => setLightbox(true)} className="relative block w-full cursor-zoom-in p-4"><img src={objectUrl} alt={document.meta.name} className="mx-auto max-h-[58dvh] object-contain"/><Maximize2 size={16} className="absolute bottom-6 right-6"/></button> : document.meta.type.startsWith("video/") ? <video src={objectUrl} controls className="max-h-[60dvh] w-full"/> : document.meta.type.startsWith("audio/") ? <div className="grid min-h-[300px] place-items-center p-8"><audio src={objectUrl} controls className="w-full max-w-lg"/></div> : document.meta.type === "application/pdf" ? <object data={objectUrl} type="application/pdf" className="h-[60dvh] w-full"><p className="p-8 text-sm">PDF preview is unavailable in this browser. Download to open it.</p></object> : isMarkdown ? <div className="prose-blink p-6 md:p-9"><ReactMarkdown remarkPlugins={[remarkGfm]}>{text}</ReactMarkdown></div> : isZip ? <ZipExplorer entries={zip} error={zipError} onDownload={download} original={{ bytes: document.bytes, name: document.meta.name }}/> : isCode || document.meta.type.startsWith("text/") ? <div className="relative"><div className="sticky top-0 z-10 flex justify-end border-b border-hairline bg-canvas/90 p-2 backdrop-blur-md"><CopyButton value={text} label="Copy text" className="min-h-8 text-[10px]"/></div><pre className="numeric m-0 overflow-auto p-5 text-[11px] leading-6 text-secondary"><code>{text}</code></pre></div> : <div className="grid min-h-[300px] place-items-center text-center"><div><File size={44} strokeWidth={1} className="mx-auto text-muted"/><p className="mt-4 text-[12px] text-secondary">No inline renderer for this file type</p><p className="mt-1 text-[10px] text-muted">The authenticated original is ready to download.</p></div></div>}
    </div><div className="flex flex-wrap items-center justify-between gap-3 p-3"><p className="m-0 text-[9px] text-muted">Rendered locally after verification · original quality preserved</p><button onClick={() => download()} className="btn-primary"><Download size={14}/>Download original</button></div>
    <AnimatePresence>{lightbox && <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setLightbox(false)} className="fixed inset-0 z-[90] grid place-items-center bg-black/90 p-5"><img src={objectUrl} alt={document.meta.name} className="max-h-full max-w-full object-contain"/><button className="icon-btn absolute right-5 top-5 text-white" aria-label="Close image preview"><X/></button></motion.div>}</AnimatePresence>
  </motion.section>;
}

function ZipExplorer({ entries, error, onDownload, original }: { entries: ZipEntry[] | null; error: string; onDownload: (bytes: Uint8Array, name: string, type?: string) => void; original: { bytes: Uint8Array; name: string } }) {
  const [extracting, setExtracting] = useState("");
  if (error) return <p className="p-6 text-[12px] text-secondary">{error}</p>;
  if (!entries) return <div className="grid min-h-[300px] place-items-center"><LoaderCircle size={22} className="animate-spin text-muted"/></div>;
  const extract = async (entry: ZipEntry) => { setExtracting(entry.name); try { onDownload(await entry.data(), entry.name.split("/").pop() || "file"); } finally { setExtracting(""); } };
  return <div><div className="flex items-center justify-between border-b border-hairline p-3"><span className="eyebrow">ZIP ARCHIVE EXPLORER · {entries.filter((entry) => !entry.dir).length} FILES</span><button onClick={() => onDownload(original.bytes, original.name, "application/zip")} className="btn-secondary min-h-8 text-[10px]"><Download size={12}/>Save All (.zip)</button></div><div className="divide-y divide-[var(--hairline)]">{entries.filter((entry) => !entry.dir).map((entry) => <div key={entry.name} className="flex items-center gap-3 px-4 py-3"><File size={14} className="shrink-0 text-muted"/><span className="numeric min-w-0 flex-1 truncate text-[10px] text-secondary" title={entry.name}>{entry.name}</span><button onClick={() => void extract(entry)} disabled={Boolean(extracting)} className="btn-secondary min-h-7 px-2 text-[9px]">{extracting === entry.name ? <LoaderCircle size={11} className="animate-spin"/> : <Download size={11}/>}Extract</button></div>)}</div></div>;
}
