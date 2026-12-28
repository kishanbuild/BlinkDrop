"use client";
/* eslint-disable @next/next/no-img-element -- Local blob thumbnails cannot use Next's remote image optimizer. */
import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import {
  Archive,
  ArrowRight,
  File,
  FileImage,
  FileText,
  FileVideo2,
  Flame,
  FolderUp,
  Link2,
  LoaderCircle,
  LockKeyhole,
  Plus,
  Share2,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { GlobalDropOverlay } from "@/components/GlobalDropOverlay";
import { useApp } from "@/components/providers";
import { CheckDraw, CopyButton } from "@/components/ui/Controls";
import { QrFrame } from "@/components/visuals/QrFrame";
import { SecurityToggles, useRuntimeConfig } from "./DropControls";
import {
  defaultDropOptions,
  sealAndUpload,
  type DropOptions,
  type Expiry,
  type SealedDrop,
  type UploadTelemetry,
} from "./uploader";
import { formatBytes, formatDuration, GLOBAL_DROP_LIMIT } from "@/lib/share";
import { generateShortId } from "@/lib/url-security";
import { setNearbyHandoff } from "@/features/p2p/handoff";
import { useCipherText } from "@/hooks/useCipherText";
import { readDroppedEntry } from "@/lib/file-entry";
import { EASE_OUT_EXPO, SPRING_SMOOTH, SPRING_SNAPPY, triggerHaptic } from "@/lib/motion";

type StagedFile = { id: string; file: File; path: string; preview?: string };
const EXPIRY_OPTIONS: Expiry[] = ["1h", "24h", "7d", "30d"];
const STAGE_LABELS: Record<UploadTelemetry["stage"], string> = {
  zipping: "Bundling archive",
  sealing: "Sealing in browser",
  uploading: "Uploading ciphertext",
  linking: "Creating short link",
};

export function GlobalWorkbench({ embedded = false }: { embedded?: boolean } = {}) {
  const [files, setFiles] = useState<StagedFile[]>([]);
  const [options, setOptions] = useState<DropOptions>(defaultDropOptions);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [zoneHover, setZoneHover] = useState(false);
  const [busy, setBusy] = useState(false);
  const [telemetry, setTelemetry] = useState<UploadTelemetry | null>(null);
  const [result, setResult] = useState<SealedDrop | null>(null);
  const [error, setError] = useState("");
  const [overLimit, setOverLimit] = useState(false);

  const fileInput = useRef<HTMLInputElement>(null);
  const folderInput = useRef<HTMLInputElement>(null);
  const workbench = useRef<HTMLDivElement>(null);
  const { upsertTransfer, toast } = useApp();
  const router = useRouter();
  const config = useRuntimeConfig();
  const reducedMotion = useReducedMotion();

  const total = files.reduce((sum, item) => sum + item.file.size, 0);
  const isGated = options.passkeyEnabled || options.inviteEnabled;
  const securitySummary = options.passkeyEnabled
    ? "Passkey"
    : options.inviteEnabled
      ? "Email invite"
      : options.passphraseEnabled
        ? "Passphrase"
        : options.encrypted
          ? "E2EE #k="
          : "Public link";

  const { scrollYProgress } = useScroll({ target: workbench, offset: ["start 85%", "end start"] });
  const rotateX = useTransform(scrollYProgress, [0, 0.45], [3, 0]);
  const scale = useTransform(scrollYProgress, [0, 0.5], [0.98, 1]);
  const y = useTransform(scrollYProgress, [0, 1], [0, -24]);

  useEffect(() => {
    folderInput.current?.setAttribute("webkitdirectory", "");
  }, []);

  const addFiles = useCallback(
    (incoming: { file: File; path?: string }[]) => {
      setError("");
      setOverLimit(false);
      const staged = incoming.map(({ file, path }) => ({
        id: generateShortId(10),
        file,
        path: path || file.name,
        preview: file.type.startsWith("image/") ? URL.createObjectURL(file) : undefined,
      }));
      setFiles((current) => [...current, ...staged].slice(0, 200));
      const nextTotal = staged.reduce((sum, item) => sum + item.file.size, 0) + total;
      if (nextTotal > GLOBAL_DROP_LIMIT) setOverLimit(true);
    },
    [total],
  );

  const remove = (id: string) =>
    setFiles((current) => {
      const target = current.find((item) => item.id === id);
      if (target?.preview) URL.revokeObjectURL(target.preview);
      return current.filter((item) => item.id !== id);
    });

  const onDrop = useCallback(
    async (data: DataTransfer) => {
      setZoneHover(false);
      const entries = Array.from(data.items)
        .map((item) => item.webkitGetAsEntry?.())
        .filter((entry): entry is FileSystemEntry => Boolean(entry));
      if (entries.length) {
        try {
          addFiles((await Promise.all(entries.map((entry) => readDroppedEntry(entry)))).flat());
        } catch {
          setError("This browser could not read that folder. Try selecting the folder with the picker.");
        }
      } else {
        addFiles(Array.from(data.files).map((file) => ({ file })));
      }
    },
    [addFiles],
  );

  useEffect(() => {
    const paste = (event: ClipboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.matches("input,textarea,[contenteditable=true]")) return;
      const pastedFiles = Array.from(event.clipboardData?.files || []);
      if (pastedFiles.length) {
        event.preventDefault();
        addFiles(pastedFiles.map((file) => ({ file })));
        toast({
          title: `${pastedFiles.length} pasted ${pastedFiles.length === 1 ? "image" : "files"} staged`,
          tone: "success",
        });
        return;
      }
      const text = event.clipboardData?.getData("text/plain");
      if (text?.trim()) {
        localStorage.setItem("blinkdrop:intake:text", text);
        toast({
          title: "Text copied to BlinkDrop",
          description: "Turn the clipboard into an encrypted snippet or Markdown note.",
          actions: [
            { label: "Open Code", onClick: () => router.push("/code-snippets?paste=1") },
            { label: "Markdown", onClick: () => router.push("/txt-share?paste=1") },
          ],
        });
      }
    };
    window.addEventListener("paste", paste);
    return () => window.removeEventListener("paste", paste);
  }, [addFiles, router, toast]);

  const submit = async () => {
    if (!files.length || busy) return;
    if (total > GLOBAL_DROP_LIMIT) {
      setOverLimit(true);
      return;
    }
    if (options.passphraseEnabled && options.passphrase.length < 8) {
      setSettingsOpen(true);
      setError("Use at least 8 characters for your passphrase.");
      return;
    }
    setBusy(true);
    setError("");
    setResult(null);
    const transferId = generateShortId(12);
    const started = performance.now();
    const name =
      files.length === 1
        ? files[0]?.file.name || "drop"
        : `BlinkDrop-${new Date().toISOString().slice(0, 10)}.zip`;
    upsertTransfer({
      id: transferId,
      name,
      size: total,
      kind: "vault",
      status: "active",
      progress: 0,
      createdAt: started,
      detail: "Preparing local payload",
    });
    try {
      let bytes: Uint8Array;
      let type = files[0]?.file.type || "application/octet-stream";
      if (files.length > 1 || files.some((item) => item.path.includes("/"))) {
        const JSZip = (await import("jszip")).default;
        const zip = new JSZip();
        files.forEach((item) => zip.file(item.path, item.file));
        bytes = await zip.generateAsync(
          { type: "uint8array", compression: "DEFLATE", compressionOptions: { level: 6 } },
          (metadata) =>
            setTelemetry({
              stage: "zipping",
              progress: metadata.percent / 100,
              loaded: (total * metadata.percent) / 100,
              total,
            }),
        );
        type = "application/zip";
      } else {
        bytes = new Uint8Array(
          await (files[0]?.file.arrayBuffer() ?? Promise.resolve(new ArrayBuffer(0))),
        );
      }
      const drop = await sealAndUpload(bytes, name, type, options, (next) => {
        setTelemetry(next);
        upsertTransfer({
          id: transferId,
          name,
          size: total,
          kind: "vault",
          status: "active",
          progress:
            next.stage === "uploading"
              ? next.progress
              : next.stage === "linking"
                ? 0.98
                : next.progress * 0.15,
          speed: next.speed,
          eta: next.eta,
          createdAt: started,
          detail: `${next.stage} · real byte progress`,
        });
      });
      const elapsed = (performance.now() - started) / 1000;
      setResult(drop);
      setTelemetry(null);
      triggerHaptic("success");
      upsertTransfer({
        id: transferId,
        name,
        size: total,
        kind: "vault",
        status: "complete",
        progress: 1,
        createdAt: started,
        detail: `Sealed in ${formatDuration(elapsed)} · expires ${options.ttl}`,
        shortUrl: drop.shortUrl,
        deleteToken: drop.deleteToken,
        dropId: drop.id,
      });
      toast({
        title: "Sealed & ready",
        description: `Expires in ${options.ttl}${drop.shortUrl.includes("#k=") ? " · Key in #fragment" : " · Access policy applied"}`,
        tone: "success",
      });
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : "Upload failed.";
      setError(message);
      setTelemetry(null);
      upsertTransfer({
        id: transferId,
        name,
        size: total,
        kind: "vault",
        status: "error",
        progress: 0,
        createdAt: started,
        detail: message,
      });
      toast({ title: "Drop not created", description: message, tone: "error" });
    } finally {
      setBusy(false);
    }
  };

  const handoff = () => {
    setNearbyHandoff(files.map((item) => item.file));
    router.push("/nearby?handoff=1");
  };

  const progressScale = telemetry
    ? telemetry.stage === "uploading"
      ? Math.max(0.08, telemetry.progress)
      : telemetry.stage === "linking"
        ? 0.96
        : Math.max(0.06, telemetry.progress * 0.35)
    : 0;

  return (
    <div
      ref={workbench}
      className="relative mx-auto w-full max-w-[680px]"
      style={embedded ? undefined : { perspective: 1200 }}
    >
      <GlobalDropOverlay
        label="Release to stage · seal locally with AES-256-GCM"
        onDrop={(data) => void onDrop(data)}
      />

      <motion.div
        style={
          embedded || reducedMotion
            ? { transformOrigin: "50% 0%" }
            : { rotateX, scale, y, transformOrigin: "50% 0%" }
        }
        className="surface-card overflow-hidden rounded-2xl p-2"
      >
        <AnimatePresence mode="wait" initial={false}>
          {result ? (
            <ShareReady
              key="ready"
              result={result}
              ttl={options.ttl}
              onReset={() => {
                setResult(null);
                setFiles([]);
                setOptions(defaultDropOptions);
                setSettingsOpen(false);
              }}
            />
          ) : (
            <motion.div
              key="editor"
              initial={reducedMotion ? { opacity: 1 } : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.985 }}
              transition={{ duration: reducedMotion ? 0 : 0.16, ease: EASE_OUT_EXPO }}
              className="rounded-xl border border-hairline bg-canvas p-3 sm:p-4"
            >
              {/* Quiet minimal header bar */}
              <div className="mb-3 flex items-center justify-between px-1">
                <span className="flex items-center gap-2 text-[11.5px] font-medium text-secondary">
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ background: "var(--success)" }}
                    aria-hidden="true"
                  />
                  Encrypted drop
                </span>
                <span className="numeric text-[10px] text-muted">50 MB max · No account</span>
              </div>

              {/* Clean tactile drop surface */}
              <motion.button
                type="button"
                disabled={busy}
                onClick={() => fileInput.current?.click()}
                onDragEnter={(event) => {
                  event.preventDefault();
                  setZoneHover(true);
                }}
                onDragOver={(event) => {
                  event.preventDefault();
                  setZoneHover(true);
                }}
                onDragLeave={() => setZoneHover(false)}
                onDrop={(event) => {
                  event.preventDefault();
                  event.stopPropagation();
                  void onDrop(event.dataTransfer);
                }}
                animate={
                  reducedMotion
                    ? undefined
                    : { scale: zoneHover ? 1.008 : 1 }
                }
                transition={SPRING_SNAPPY}
                className={`group relative flex min-h-[164px] w-full flex-col items-center justify-center overflow-hidden rounded-xl border border-dashed px-5 py-6 text-center transition-[background-color,border-color] duration-150 ease-[var(--ease-out)] active:scale-[0.992] sm:min-h-[212px] sm:px-6 sm:py-8 ${
                  overLimit
                    ? "border-red-500/45 bg-red-500/[0.03]"
                    : zoneHover
                      ? "border-primary bg-elevated/70"
                      : "border-hairline bg-surface/40 hover:border-hairline-strong hover:bg-surface/80"
                }`}
              >
                <input
                  ref={fileInput}
                  type="file"
                  multiple
                  className="hidden"
                  onChange={(event) => {
                    addFiles(Array.from(event.target.files || []).map((file) => ({ file })));
                    event.target.value = "";
                  }}
                />
                <input
                  ref={folderInput}
                  type="file"
                  multiple
                  className="hidden"
                  onChange={(event) => {
                    addFiles(
                      Array.from(event.target.files || []).map((file) => ({
                        file,
                        path:
                          (file as File & { webkitRelativePath?: string }).webkitRelativePath ||
                          file.name,
                      })),
                    );
                    event.target.value = "";
                  }}
                />

                <motion.span
                  animate={
                    reducedMotion
                      ? undefined
                      : { y: zoneHover ? -4 : 0, scale: zoneHover ? 1.05 : 1 }
                  }
                  transition={SPRING_SNAPPY}
                  className="mb-4 grid h-12 w-12 place-items-center rounded-xl border border-hairline bg-surface text-secondary shadow-[var(--specular)] transition-colors duration-150 group-hover:border-hairline-strong group-hover:text-primary"
                >
                  <UploadCloud size={21} strokeWidth={1.3} />
                </motion.span>

                <AnimatePresence mode="wait" initial={false}>
                  <motion.span
                    key={zoneHover ? "release" : "idle"}
                    initial={reducedMotion ? { opacity: 1 } : { opacity: 0, filter: "blur(2px)", y: 2 }}
                    animate={{ opacity: 1, filter: "blur(0px)", y: 0 }}
                    exit={reducedMotion ? { opacity: 0 } : { opacity: 0, filter: "blur(2px)", y: -2 }}
                    transition={{ duration: reducedMotion ? 0 : 0.14 }}
                    className="text-[14px] font-medium tracking-[-.015em] text-primary"
                  >
                    {zoneHover ? "Release to stage files" : "Drop files or folders"}
                  </motion.span>
                </AnimatePresence>

                <span className="mt-1.5 text-[12px] text-muted">
                  or click to browse · paste with <kbd>⌘V</kbd>
                </span>
              </motion.button>

              {/* Secondary quick actions */}
              <div className="mt-2.5 flex items-center justify-between px-0.5">
                <button
                  type="button"
                  onClick={() => folderInput.current?.click()}
                  className="inline-flex min-h-8 items-center gap-1.5 rounded-lg px-2 text-[11.5px] text-muted transition-[background-color,color,transform] duration-150 ease-[var(--ease-out)] hover:bg-hover hover:text-primary active:scale-[0.97]"
                >
                  <FolderUp size={13} strokeWidth={1.5} />
                  Select folder
                </button>
                {files.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      files.forEach((item) => {
                        if (item.preview) URL.revokeObjectURL(item.preview);
                      });
                      setFiles([]);
                      setOverLimit(false);
                    }}
                    className="inline-flex min-h-8 items-center gap-1.5 rounded-lg px-2 text-[11.5px] text-muted transition-[background-color,color,transform] duration-150 ease-[var(--ease-out)] hover:bg-hover hover:text-primary active:scale-[0.97]"
                  >
                    <Trash2 size={12} />
                    Clear
                  </button>
                )}
              </div>

              {/* Staged queue */}
              <AnimatePresence initial={false}>
                {files.length > 0 && (
                  <motion.div
                    initial={reducedMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
                    animate={reducedMotion ? { opacity: 1 } : { opacity: 1, height: "auto" }}
                    exit={reducedMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
                    transition={reducedMotion ? { duration: 0.12 } : SPRING_SMOOTH}
                    className="overflow-hidden"
                  >
                    <div className="mt-2 flex items-center justify-between border-t border-hairline pt-3">
                      <span className="numeric text-[11px] text-secondary">
                        {files.length} {files.length === 1 ? "file" : "files"} · {formatBytes(total)}
                      </span>
                      {(files.length > 1 || files.some((item) => item.path.includes("/"))) && (
                        <span className="pill py-0.5 text-[10px]">
                          <Archive size={10} />
                          Auto ZIP
                        </span>
                      )}
                    </div>
                    <motion.div layout className="mt-2 max-h-[168px] space-y-1.5 overflow-y-auto pr-0.5">
                      {files.map((item) => (
                        <motion.div
                          layout
                          key={item.id}
                          initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
                          transition={{ duration: reducedMotion ? 0 : 0.18, ease: EASE_OUT_EXPO }}
                          className="group flex items-center gap-2.5 rounded-lg border border-hairline bg-surface p-2"
                        >
                          {item.preview ? (
                            <img src={item.preview} alt="" className="h-8 w-8 rounded-md object-cover" />
                          ) : (
                            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-elevated text-muted">
                              <FileTypeIcon file={item.file} />
                            </span>
                          )}
                          <div className="min-w-0 flex-1">
                            <p className="m-0 truncate text-[12px] text-primary" title={item.path}>
                              {item.path}
                            </p>
                            <p className="numeric m-0 mt-0.5 text-[10px] text-muted">
                              {formatBytes(item.file.size)}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => remove(item.id)}
                            className="icon-btn h-7 w-7 opacity-100 transition-opacity duration-150 sm:opacity-0 sm:group-hover:opacity-100"
                            aria-label={`Remove ${item.path}`}
                          >
                            <X size={12} />
                          </button>
                        </motion.div>
                      ))}
                    </motion.div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Inline minimal options bar */}
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-hairline pt-3">
                <div
                  role="radiogroup"
                  aria-label="Expiration time"
                  className="inline-flex rounded-lg border border-hairline bg-surface p-0.5"
                >
                  {EXPIRY_OPTIONS.map((ttl) => {
                    const active = options.ttl === ttl;
                    return (
                      <button
                        key={ttl}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => setOptions({ ...options, ttl })}
                        className={`relative h-7 rounded-md px-2.5 text-[11px] transition-[color,transform] duration-150 ease-[var(--ease-out)] active:scale-[0.96] ${
                          active ? "font-medium text-primary" : "text-muted hover:text-secondary"
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="workbench-expiry-pill"
                            transition={SPRING_SNAPPY}
                            className="absolute inset-0 rounded-md border border-hairline bg-elevated"
                          />
                        )}
                        <span className="numeric relative">{ttl}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-pressed={options.burn}
                    onClick={() => {
                      setOptions({ ...options, burn: !options.burn });
                      triggerHaptic("light");
                    }}
                    className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-medium transition-[background-color,border-color,color,transform] duration-150 ease-[var(--ease-out)] active:scale-[0.96] ${
                      options.burn
                        ? "border-amber-500/35 bg-amber-500/10 text-primary"
                        : "border-hairline bg-surface text-muted hover:border-hairline-strong hover:text-secondary"
                    }`}
                  >
                    <Flame
                      size={12}
                      strokeWidth={1.6}
                      style={{ color: options.burn ? "var(--warning)" : undefined }}
                    />
                    Burn 1×
                  </button>

                  <button
                    type="button"
                    aria-expanded={settingsOpen}
                    onClick={() => setSettingsOpen((open) => !open)}
                    className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-medium transition-[background-color,border-color,color,transform] duration-150 ease-[var(--ease-out)] active:scale-[0.96] ${
                      settingsOpen
                        ? "border-hairline-strong bg-elevated text-primary"
                        : "border-hairline bg-surface text-secondary hover:border-hairline-strong hover:text-primary"
                    }`}
                  >
                    <SlidersHorizontal size={12} strokeWidth={1.6} />
                    <span>{securitySummary}</span>
                  </button>
                </div>
              </div>

              {/* Expandable minimal security panel */}
              <AnimatePresence initial={false}>
                {settingsOpen && (
                  <motion.div
                    initial={reducedMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
                    animate={reducedMotion ? { opacity: 1 } : { height: "auto", opacity: 1 }}
                    exit={reducedMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
                    transition={reducedMotion ? { duration: 0.12 } : SPRING_SMOOTH}
                    className="overflow-hidden"
                  >
                    <div className="mt-3 rounded-xl border border-hairline bg-surface p-3.5">
                      <SecurityToggles options={options} setOptions={setOptions} config={config} />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Size ceiling handoff */}
              {overLimit && (
                <div className="mt-3 rounded-lg border border-amber-500/25 bg-amber-500/5 p-3">
                  <p className="m-0 text-[11.5px] leading-relaxed" style={{ color: "var(--warning)" }}>
                    Exceeds the 50 MB Global Link limit — hand off directly to Nearby (P2P) with no
                    cloud cap.
                  </p>
                  <button
                    type="button"
                    onClick={handoff}
                    className="mt-2 inline-flex items-center gap-1 text-[11.5px] font-medium text-primary"
                  >
                    Switch to Nearby <ArrowRight size={12} />
                  </button>
                </div>
              )}

              {error && (
                <p role="alert" className="mb-0 mt-3 text-[11.5px] leading-relaxed" style={{ color: "var(--danger)" }}>
                  {error}
                </p>
              )}

              {/* Primary CTA with inline GPU-composited progress morph */}
              <button
                type="button"
                disabled={!files.length || busy || overLimit}
                onClick={() => void submit()}
                className="btn-primary relative mt-3.5 w-full overflow-hidden"
              >
                {busy && telemetry && (
                  <motion.span
                    aria-hidden="true"
                    className="absolute inset-0 origin-left bg-canvas/20"
                    initial={false}
                    animate={{ scaleX: progressScale }}
                    transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
                  />
                )}
                <span className="relative inline-flex items-center gap-2">
                  {busy ? (
                    <>
                      <LoaderCircle size={14} className="animate-spin" />
                      <span>
                        {telemetry ? STAGE_LABELS[telemetry.stage] : "Preparing"}
                        {telemetry?.stage === "uploading"
                          ? ` · ${Math.round(telemetry.progress * 100)}%`
                          : ""}
                      </span>
                      {telemetry?.speed ? (
                        <span className="numeric text-[11px] opacity-75">
                          {formatBytes(telemetry.speed)}/s
                        </span>
                      ) : null}
                    </>
                  ) : (
                    <>
                      <LockKeyhole size={14} strokeWidth={1.6} />
                      <span>
                        {options.encrypted && !isGated
                          ? "Seal & create link"
                          : "Create protected link"}
                      </span>
                      <ArrowRight size={13} />
                    </>
                  )}
                </span>
              </button>

              {/* Quiet trust footer */}
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 px-1 text-[10.5px] text-muted">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck size={12} style={{ color: "var(--success)" }} />
                  {config.storageProvider === "supabase"
                    ? "Supabase encrypted vault"
                    : "Local dev adapter"}
                </span>
                <span>Original quality · revoke token stored locally</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}

function FileTypeIcon({ file }: { file: File }) {
  if (file.type.startsWith("image/")) return <FileImage size={15} strokeWidth={1.5} />;
  if (file.type.startsWith("video/")) return <FileVideo2 size={15} strokeWidth={1.5} />;
  if (file.type.startsWith("text/")) return <FileText size={15} strokeWidth={1.5} />;
  return <File size={15} strokeWidth={1.5} />;
}

function ShareReady({
  result,
  ttl,
  onReset,
}: {
  result: SealedDrop;
  ttl: string;
  onReset: () => void;
}) {
  const [remaining, setRemaining] = useState("");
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
        days ? `${days}d ${hours}h` : hours ? `${hours}h ${minutes}m` : `${minutes}m ${Math.floor(seconds % 60)}s`,
      );
    };
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [result.expiresAt]);

  return (
    <motion.div
      key="share"
      initial={
        reducedMotion
          ? { opacity: 0 }
          : { opacity: 0, scale: 0.98, clipPath: "inset(4% round 12px)" }
      }
      animate={{ opacity: 1, scale: 1, clipPath: "inset(0% round 12px)" }}
      transition={reducedMotion ? { duration: 0.14 } : SPRING_SMOOTH}
      className="grid gap-3 rounded-xl border border-hairline bg-canvas p-4 sm:grid-cols-[196px_1fr] sm:p-5"
    >
      <div className="grid place-items-center rounded-xl border border-hairline bg-surface p-4">
        <QrFrame value={result.shortUrl} size={156} />
      </div>
      <div className="flex min-w-0 flex-col justify-center rounded-xl border border-hairline bg-surface p-4 sm:p-5">
        <div className="flex items-center gap-3">
          <CheckDraw size={30} />
          <div>
            <p className="m-0 text-[11px] font-medium" style={{ color: "var(--success)" }}>
              Sealed &amp; ready
            </p>
            <h2 className="m-0 mt-0.5 text-lg font-medium tracking-[-.03em]">
              Your drop is ready to share.
            </h2>
          </div>
        </div>
        <div className="mt-4 flex items-center gap-2 rounded-lg border border-hairline bg-canvas p-1.5 pl-3">
          <Link2 size={14} className="shrink-0 text-muted" />
          <input
            readOnly
            value={result.shortUrl}
            onFocus={(event) => event.target.select()}
            className="numeric min-w-0 flex-1 bg-transparent text-[10.5px] text-secondary outline-none"
            aria-label="Share link"
          />
          <CopyButton value={result.shortUrl} className="min-h-8 shrink-0 px-3 text-[11px]" />
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          <span className="pill text-[10px]" style={{ color: "var(--success)" }}>
            <ShieldCheck size={11} />
            {result.accessMode === "e2ee_fragment"
              ? "AES-256-GCM · #k="
              : result.accessMode === "e2ee_passphrase"
                ? "AES-256-GCM · passphrase"
                : result.accessMode.replace("_", " ")}
          </span>
          <span className="pill numeric text-[10px]" style={{ color: "var(--warning)" }}>
            Expires in {remaining || ttl}
          </span>
          {result.pickupCode && (
            <span className="pill numeric text-[10px]">
              Pickup {result.pickupCode.slice(0, 3)} {result.pickupCode.slice(3)}
            </span>
          )}
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            className="btn-primary min-h-9 text-[12px]"
            onClick={() => {
              if (navigator.share) {
                void navigator.share({ title: "BlinkDrop encrypted drop", url: result.shortUrl });
              } else {
                void navigator.clipboard.writeText(result.shortUrl);
              }
            }}
          >
            <Share2 size={13} />
            Share
          </button>
          <button type="button" className="btn-secondary min-h-9 text-[12px]" onClick={onReset}>
            <Plus size={13} />
            New drop
          </button>
        </div>
        <div className="mt-4 flex items-center justify-between border-t border-hairline pt-2.5 text-[9.5px] text-muted">
          <span>
            Object <span className="numeric text-secondary">{cipherId}.blinkdrop</span>
          </span>
          <span className="numeric uppercase">{result.storageProvider}</span>
        </div>
      </div>
    </motion.div>
  );
}
