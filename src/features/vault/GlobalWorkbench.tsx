"use client";
/* eslint-disable @next/next/no-img-element -- Local blob thumbnails cannot use Next's remote image optimizer. */
import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { Archive, ArrowRight, Check, ChevronRight, File, FileImage, FileText, FileVideo2, FolderUp, Link2, LoaderCircle, LockKeyhole, Plus, Share2, ShieldCheck, Trash2, UploadCloud, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { GlobalDropOverlay } from "@/components/GlobalDropOverlay";
import { useApp } from "@/components/providers";
import { CheckDraw, CopyButton } from "@/components/ui/Controls";
import { EnvelopeDiagram } from "@/components/visuals/EnvelopeDiagram";
import { QrFrame } from "@/components/visuals/QrFrame";
import { DropControls, useRuntimeConfig } from "./DropControls";
import { defaultDropOptions, sealAndUpload, type DropOptions, type SealedDrop, type UploadTelemetry } from "./uploader";
import { formatBytes, formatDuration, GLOBAL_DROP_LIMIT } from "@/lib/share";
import { generateShortId } from "@/lib/url-security";
import { setNearbyHandoff } from "@/features/p2p/handoff";
import { useCipherText } from "@/hooks/useCipherText";
import { readDroppedEntry } from "@/lib/file-entry";
import { SPRING_SMOOTH, triggerHaptic } from "@/lib/motion";

type StagedFile = { id: string; file: File; path: string; preview?: string };
const stages = [{ id: "zipping", label: "Bundle", detail: "Lossless JSZip archive" },{ id: "sealing", label: "Seal", detail: "AES-256-GCM in this tab" },{ id: "uploading", label: "Upload", detail: "Measured network throughput" },{ id: "linking", label: "Shorten", detail: "CSPRNG slug + expiry policy" }];

export function GlobalWorkbench({ embedded = false }: { embedded?: boolean } = {}) {
  const [files, setFiles] = useState<StagedFile[]>([]); const [options, setOptions] = useState<DropOptions>(defaultDropOptions);
  const [busy, setBusy] = useState(false); const [telemetry, setTelemetry] = useState<UploadTelemetry | null>(null); const [result, setResult] = useState<SealedDrop | null>(null); const [error, setError] = useState("");
  const [overLimit, setOverLimit] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null); const folderInput = useRef<HTMLInputElement>(null); const workbench = useRef<HTMLDivElement>(null);
  const { upsertTransfer, toast } = useApp(); const router = useRouter(); const config = useRuntimeConfig();
  const total = files.reduce((sum, item) => sum + item.file.size, 0);
  const reducedMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: workbench, offset: ["start 80%", "end start"] });
  const rotateX = useTransform(scrollYProgress, [0, .45], [4, 0]); const scale = useTransform(scrollYProgress, [0, .5], [.975, 1]); const y = useTransform(scrollYProgress, [0, 1], [0, -30]);
  useEffect(() => { folderInput.current?.setAttribute("webkitdirectory", ""); }, []);
  const addFiles = useCallback((incoming: { file: File; path?: string }[]) => {
    setError(""); setOverLimit(false);
    const staged = incoming.map(({ file, path }) => ({ id: generateShortId(10), file, path: path || file.name, preview: file.type.startsWith("image/") ? URL.createObjectURL(file) : undefined }));
    setFiles((current) => [...current, ...staged].slice(0, 200));
    const nextTotal = staged.reduce((sum, item) => sum + item.file.size, 0) + total;
    if (nextTotal > GLOBAL_DROP_LIMIT) setOverLimit(true);
  }, [total]);
  const remove = (id: string) => setFiles((current) => { const target = current.find((item) => item.id === id); if (target?.preview) URL.revokeObjectURL(target.preview); return current.filter((item) => item.id !== id); });
  
  const onDrop = useCallback(async (data: DataTransfer) => {
    const entries = Array.from(data.items).map((item) => item.webkitGetAsEntry?.()).filter((entry): entry is FileSystemEntry => Boolean(entry));
    if (entries.length) {
      try { addFiles((await Promise.all(entries.map((entry) => readDroppedEntry(entry)))).flat()); }
      catch { setError("This browser could not read that folder. Try selecting the folder with the picker."); }
    } else addFiles(Array.from(data.files).map((file) => ({ file })));
  }, [addFiles]);
  useEffect(() => {
    const paste = (event: ClipboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.matches("input,textarea,[contenteditable=true]")) return;
      const pastedFiles = Array.from(event.clipboardData?.files || []);
      if (pastedFiles.length) { event.preventDefault(); addFiles(pastedFiles.map((file) => ({ file }))); toast({ title: `${pastedFiles.length} pasted ${pastedFiles.length === 1 ? "image" : "files"} staged`, tone: "success" }); return; }
      const text = event.clipboardData?.getData("text/plain");
      if (text?.trim()) {
        localStorage.setItem("blinkdrop:intake:text", text);
        toast({ title: "Text copied to BlinkDrop", description: "Turn the clipboard into an encrypted snippet or Markdown note.", actions: [{ label: "Open Code", onClick: () => router.push("/code-snippets?paste=1") },{ label: "Markdown", onClick: () => router.push("/txt-share?paste=1") }] });
      }
    };
    window.addEventListener("paste", paste); return () => window.removeEventListener("paste", paste);
  }, [addFiles, router, toast]);
  const submit = async () => {
    if (!files.length || busy) return;
    if (total > GLOBAL_DROP_LIMIT) { setOverLimit(true); return; }
    if (options.passphraseEnabled && options.passphrase.length < 8) { setError("Use at least 8 characters for your passphrase."); return; }
    setBusy(true); setError(""); setResult(null);
    const transferId = generateShortId(12); const started = performance.now(); const name = files.length === 1 ? files[0]?.file.name || "drop" : `BlinkDrop-${new Date().toISOString().slice(0,10)}.zip`;
    upsertTransfer({ id: transferId, name, size: total, kind: "vault", status: "active", progress: 0, createdAt: started, detail: "Preparing local payload" });
    try {
      let bytes: Uint8Array; let type = files[0]?.file.type || "application/octet-stream";
      if (files.length > 1 || files.some((item) => item.path.includes("/"))) {
        const JSZip = (await import("jszip")).default; const zip = new JSZip();
        files.forEach((item) => zip.file(item.path, item.file));
        bytes = await zip.generateAsync({ type: "uint8array", compression: "DEFLATE", compressionOptions: { level: 6 } }, (metadata) => setTelemetry({ stage: "zipping", progress: metadata.percent / 100, loaded: total * metadata.percent / 100, total }));
        type = "application/zip";
      } else bytes = new Uint8Array(await (files[0]?.file.arrayBuffer() ?? Promise.resolve(new ArrayBuffer(0))));
      const drop = await sealAndUpload(bytes, name, type, options, (next) => {
        setTelemetry(next);
        upsertTransfer({ id: transferId, name, size: total, kind: "vault", status: "active", progress: next.stage === "uploading" ? next.progress : next.stage === "linking" ? .98 : next.progress * .15, speed: next.speed, eta: next.eta, createdAt: started, detail: `${next.stage} · real byte progress` });
      });
      const elapsed = (performance.now() - started) / 1000; setResult(drop); setTelemetry(null); triggerHaptic("success");
      upsertTransfer({ id: transferId, name, size: total, kind: "vault", status: "complete", progress: 1, createdAt: started, detail: `Sealed in ${formatDuration(elapsed)} · expires ${options.ttl}`, shortUrl: drop.shortUrl, deleteToken: drop.deleteToken, dropId: drop.id });
      toast({ title: "Sealed & ready", description: `Expires in ${options.ttl}${drop.shortUrl.includes("#k=") ? " · Key in #fragment" : " · Access policy applied"}`, tone: "success" });
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : "Upload failed."; setError(message); setTelemetry(null);
      upsertTransfer({ id: transferId, name, size: total, kind: "vault", status: "error", progress: 0, createdAt: started, detail: message }); toast({ title: "Drop not created", description: message, tone: "error" });
    } finally { setBusy(false); }
  };
  const handoff = () => { setNearbyHandoff(files.map((item) => item.file)); router.push("/nearby?handoff=1"); };
  return <div ref={workbench} className="relative mx-auto w-full max-w-[960px]" style={embedded ? undefined : { perspective: 1200 }}>
    <GlobalDropOverlay label="Release to stage · seal locally with AES-256-GCM" onDrop={(data) => void onDrop(data)}/>
    <motion.div style={embedded || reducedMotion ? { transformOrigin: "50% 0%" } : { rotateX, scale, y, transformOrigin: "50% 0%" }} className="surface-card overflow-hidden rounded-2xl p-2">
      <div className="flex h-10 items-center justify-between px-2"><span className="flex items-center gap-2 text-[11px] text-secondary"><span className="dot" style={{ background: "var(--success)" }}/>Global Link workbench</span><span className="numeric text-[9px] text-muted">MAX 50 MB · ZERO SIGN-UP</span></div>
      <AnimatePresence mode="wait">{result ? <ShareReady key="ready" result={result} ttl={options.ttl} onReset={() => { setResult(null); setFiles([]); setOptions(defaultDropOptions); }}/> : <motion.div key="editor" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, scale: .985 }} className="grid gap-2 lg:grid-cols-[1.06fr_.94fr]">
        <div className="rounded-xl border border-hairline bg-canvas p-3">
          <button disabled={busy} onClick={() => fileInput.current?.click()} className={`group relative flex min-h-[176px] w-full flex-col items-center justify-center overflow-hidden rounded-lg border border-dashed px-5 text-center transition-colors ${overLimit ? "border-red-500/40" : "border-hairline hover:border-hairline-strong hover:bg-surface"}`}>
            <input ref={fileInput} type="file" multiple className="hidden" onChange={(event) => { addFiles(Array.from(event.target.files || []).map((file) => ({ file }))); event.target.value = ""; }}/>
            <input ref={folderInput} type="file" multiple className="hidden" onChange={(event) => { addFiles(Array.from(event.target.files || []).map((file) => ({ file, path: (file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name }))); event.target.value = ""; }}/>
            <span className="mb-4 grid h-11 w-11 place-items-center rounded-xl border border-hairline bg-surface text-secondary shadow-[var(--specular)] transition-transform group-hover:-translate-y-1"><UploadCloud size={20} strokeWidth={1.25}/></span>
            <span className="text-[13px] font-medium">Drop files or folders here</span><span className="mt-2 text-[11px] leading-relaxed text-muted">or click to browse · paste with <kbd>⌘V</kbd></span>
            <span className="mt-4 flex items-center gap-3 text-[10px] text-secondary"><span className="inline-flex items-center gap-1.5"><Plus size={11}/>Any file type</span><span className="h-3 w-px bg-hairline"/><span className="numeric">50 MB ceiling</span></span>
          </button>
          <div className="mt-2 flex items-center justify-between"><button onClick={() => folderInput.current?.click()} className="inline-flex min-h-8 items-center gap-1.5 rounded-md px-2 text-[10px] text-muted hover:bg-hover hover:text-primary"><FolderUp size={13} strokeWidth={1.5}/>Select folder</button>{files.length > 0 && <button onClick={() => setFiles([])} className="inline-flex min-h-8 items-center gap-1.5 rounded-md px-2 text-[10px] text-muted hover:bg-hover hover:text-primary"><Trash2 size={12}/>Clear queue</button>}</div>
          <AnimatePresence initial={false}>{files.length > 0 && <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden"><div className="mt-1 flex items-center justify-between border-t border-hairline pt-3"><span className="numeric text-[10px] text-secondary">{files.length} {files.length === 1 ? "FILE" : "FILES"} · {formatBytes(total)}</span>{(files.length > 1 || files.some((item) => item.path.includes("/"))) && <span className="pill py-1 text-[9px]"><Archive size={10}/>ZIP bundle · lossless</span>}</div><motion.div layout className="mt-2 max-h-[180px] space-y-1 overflow-y-auto pr-1">{files.map((item) => <motion.div layout key={item.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: .97 }} className="group flex items-center gap-2.5 rounded-lg border border-hairline bg-surface p-2">{item.preview ? <img src={item.preview} alt="" className="h-8 w-8 rounded-md object-cover"/> : <span className="grid h-8 w-8 place-items-center rounded-md bg-elevated text-muted"><FileTypeIcon file={item.file}/></span>}<div className="min-w-0 flex-1"><p className="m-0 truncate text-[11px] text-primary" title={item.path}>{item.path}</p><p className="numeric m-0 mt-0.5 text-[9px] text-muted">{formatBytes(item.file.size)}</p></div><button onClick={() => remove(item.id)} className="icon-btn h-7 w-7 opacity-100 transition-opacity duration-150 sm:opacity-0 sm:group-hover:opacity-100" aria-label={`Remove ${item.path}`}><X size={12}/></button></motion.div>)}</motion.div></motion.div>}</AnimatePresence>
          {overLimit && <div className="mt-3 rounded-lg border border-amber-500/25 bg-amber-500/5 p-3"><p className="m-0 text-[11px] leading-relaxed" style={{ color: "var(--warning)" }}>File exceeds the 50 MB Global Link limit — switch to Nearby (P2P) to send directly with no cloud cap.</p><button onClick={handoff} className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-primary">Switch to Nearby <ArrowRight size={12}/></button></div>}
          {error && <p role="alert" className="mb-0 mt-3 text-[11px] leading-relaxed" style={{ color: "var(--danger)" }}>{error}</p>}
          <button disabled={!files.length || busy || overLimit} onClick={() => void submit()} className="btn-primary mt-3 w-full">{busy ? <><LoaderCircle size={14} className="animate-spin"/>{telemetry?.stage === "uploading" ? `${Math.round(telemetry.progress * 100)}% uploaded` : `${telemetry?.stage || "Preparing"}…`}</> : <><LockKeyhole size={14} strokeWidth={1.5}/>{options.encrypted && !options.passkeyEnabled && !options.inviteEnabled ? "Seal & create encrypted link" : "Create protected link"}<ChevronRight size={13}/></>}</button>
          <p className="mb-0 mt-2 text-center text-[9px] text-muted">Original quality preserved · no account · creator revoke token saved locally</p>
        </div>
        <div className="flex min-w-0 flex-col gap-2">
          <DropControls options={options} setOptions={setOptions} compact/>
          <div className="flex-1 rounded-xl border border-hairline bg-surface p-3.5"><div className="flex items-center justify-between"><span className="eyebrow">LIVE PIPELINE</span><span className="numeric text-[9px] text-muted">{telemetry?.speed ? `${formatBytes(telemetry.speed)}/s` : "IDLE"}</span></div><div className="my-4 space-y-2.5">{stages.map((stage, index) => { const currentIndex = telemetry ? stages.findIndex((item) => item.id === telemetry.stage) : -1; const active = currentIndex === index; const done = currentIndex > index; return <div key={stage.id} className="flex items-center gap-3"><span className={`numeric grid h-5 w-5 place-items-center rounded-full border text-[8px] ${active ? "border-primary text-primary" : done ? "border-emerald-500/40 text-emerald-500" : "border-hairline text-muted"}`}>{done ? <Check size={10}/> : `0${index + 1}`}</span><div className="flex-1"><p className={`m-0 text-[10px] ${active || done ? "text-primary" : "text-muted"}`}>{stage.label}</p><p className="m-0 mt-0.5 text-[9px] text-muted">{stage.detail}</p></div>{active && <span className="numeric text-[9px] text-secondary">{Math.round((telemetry?.progress || 0) * 100)}%</span>}</div>; })}</div>
            {telemetry?.stage === "uploading" && <div className="mb-4 h-1 overflow-hidden rounded-full bg-elevated"><div className="h-full bg-primary transition-[width]" style={{ width: `${telemetry.progress * 100}%` }}/></div>}
            <EnvelopeDiagram activeStep={telemetry?.stage === "sealing" ? 4 : telemetry ? 5 : -1}/>
            <div className="mt-2 flex items-center gap-2 border-t border-hairline pt-3 text-[9px] text-muted"><ShieldCheck size={12} style={{ color: "var(--success)" }}/><span>{config.storageProvider === "supabase" ? "Supabase encrypted object storage" : "Local development object adapter"}</span><span className="ml-auto numeric">DTLS / TLS</span></div>
          </div>
        </div>
      </motion.div>}</AnimatePresence>
    </motion.div>
  </div>;
}

function FileTypeIcon({ file }: { file: File }) {
  if (file.type.startsWith("image/")) return <FileImage size={15} strokeWidth={1.5}/>;
  if (file.type.startsWith("video/")) return <FileVideo2 size={15} strokeWidth={1.5}/>;
  if (file.type.startsWith("text/")) return <FileText size={15} strokeWidth={1.5}/>;
  return <File size={15} strokeWidth={1.5}/>;
}

function ShareReady({ result, ttl, onReset }: { result: SealedDrop; ttl: string; onReset: () => void }) {
  const [remaining, setRemaining] = useState(""); const cipherId = useCipherText(result.id);
  useEffect(() => {
    const update = () => { if (!result.expiresAt) { setRemaining("No expiry"); return; } const seconds = Math.max(0, (new Date(result.expiresAt).getTime() - Date.now()) / 1000); const days = Math.floor(seconds / 86400); const hours = Math.floor(seconds % 86400 / 3600); const minutes = Math.floor(seconds % 3600 / 60); setRemaining(days ? `${days}d ${hours}h` : hours ? `${hours}h ${minutes}m` : `${minutes}m ${Math.floor(seconds % 60)}s`); };
    update(); const timer = window.setInterval(update, 1000); return () => window.clearInterval(timer);
  }, [result.expiresAt]);
  return <motion.div key="share" initial={{ opacity: 0, scale: .98, clipPath: "inset(4% round 12px)" }} animate={{ opacity: 1, scale: 1, clipPath: "inset(0% round 12px)" }} transition={SPRING_SMOOTH} className="grid gap-2 rounded-xl border border-hairline bg-canvas p-4 md:grid-cols-[230px_1fr] md:p-6">
    <div className="grid place-items-center rounded-xl border border-hairline bg-surface p-5"><QrFrame value={result.shortUrl} size={176}/></div>
    <div className="flex min-w-0 flex-col justify-center rounded-xl border border-hairline bg-surface p-5"><div className="flex items-center gap-3"><CheckDraw/><div><p className="eyebrow" style={{ color: "var(--success)" }}>SEALED & READY</p><h2 className="m-0 mt-1 text-xl font-medium tracking-[-.035em]">Your drop is ready to move.</h2></div></div>
      <div className="mt-5 flex items-center gap-2 rounded-lg border border-hairline bg-canvas p-2 pl-3"><Link2 size={14} className="shrink-0 text-muted"/><input readOnly value={result.shortUrl} onFocus={(event) => event.target.select()} className="numeric min-w-0 flex-1 bg-transparent text-[10px] text-secondary outline-none" aria-label="Share link"/><CopyButton value={result.shortUrl} className="min-h-8 shrink-0 text-[10px]"/></div>
      <div className="mt-3 flex flex-wrap gap-2"><span className="pill" style={{ color: "var(--success)" }}><ShieldCheck size={11}/>{result.accessMode === "e2ee_fragment" ? "AES-256-GCM · key in #fragment" : result.accessMode === "e2ee_passphrase" ? "AES-256-GCM · passphrase" : result.accessMode.replace("_", " ")}</span><span className="pill numeric" style={{ color: "var(--warning)" }}>Expires in {remaining || ttl}</span>{result.pickupCode && <span className="pill numeric">Pickup {result.pickupCode.slice(0,3)} {result.pickupCode.slice(3)}</span>}</div>
      <div className="mt-4 flex flex-wrap gap-2"><button className="btn-primary" onClick={() => { if (navigator.share) void navigator.share({ title: "BlinkDrop encrypted drop", url: result.shortUrl }); else void navigator.clipboard.writeText(result.shortUrl); }}><Share2 size={14}/>Share</button><button className="btn-secondary" onClick={onReset}><Plus size={14}/>New drop</button></div>
      <div className="mt-5 flex items-center justify-between border-t border-hairline pt-3 text-[9px] text-muted"><span>Opaque object <span className="numeric text-secondary">{cipherId}.blinkdrop</span></span><span className="numeric uppercase">{result.storageProvider} adapter</span></div>
    </div>
  </motion.div>;
}
