"use client";

import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import {
  ArrowRight,
  Flame,
  FolderUp,
  LoaderCircle,
  LockKeyhole,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { GlobalDropOverlay } from "@/components/GlobalDropOverlay";
import { useApp } from "@/components/providers";
import { setNearbyHandoff } from "@/features/p2p/handoff";
import { readDroppedEntry } from "@/lib/file-entry";
import { EASE_OUT_EXPO, SPRING_SMOOTH, SPRING_SNAPPY, triggerHaptic } from "@/lib/motion";
import { formatBytes, formatDuration, GLOBAL_DROP_LIMIT } from "@/lib/share";
import { writeStorage } from "@/lib/storage";
import { generateShortId } from "@/lib/url-security";
import { SecurityToggles, useRuntimeConfig } from "./DropControls";
import { DropZoneCard } from "./DropZoneCard";
import { ShareReadyCard } from "./ShareReadyCard";
import { StagedQueue, type StagedFile } from "./StagedQueue";
import {
  defaultDropOptions,
  sealAndUpload,
  type DropOptions,
  type Expiry,
  type SealedDrop,
  type UploadTelemetry,
} from "./uploader";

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

  const clearQueue = () => {
    files.forEach((item) => {
      if (item.preview) URL.revokeObjectURL(item.preview);
    });
    setFiles([]);
    setOverLimit(false);
  };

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
          setError(
            "This browser could not read that folder. Try selecting the folder with the picker.",
          );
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
        writeStorage("blinkdrop:intake:text", text);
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
            <ShareReadyCard
              key="ready"
              result={result}
              ttl={options.ttl}
              onReset={() => {
                setResult(null);
                clearQueue();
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

              <DropZoneCard
                fileInput={fileInput}
                folderInput={folderInput}
                busy={busy}
                overLimit={overLimit}
                zoneHover={zoneHover}
                onDragHover={setZoneHover}
                onDrop={(data) => void onDrop(data)}
                onFilesPicked={(list) =>
                  addFiles(Array.from(list || []).map((file) => ({ file })))
                }
                onFoldersPicked={(list) =>
                  addFiles(
                    Array.from(list || []).map((file) => ({
                      file,
                      path:
                        (file as File & { webkitRelativePath?: string }).webkitRelativePath ||
                        file.name,
                    })),
                  )
                }
              />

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
                    onClick={clearQueue}
                    className="inline-flex min-h-8 items-center gap-1.5 rounded-lg px-2 text-[11.5px] text-muted transition-[background-color,color,transform] duration-150 ease-[var(--ease-out)] hover:bg-hover hover:text-primary active:scale-[0.97]"
                  >
                    <Trash2 size={12} />
                    Clear
                  </button>
                )}
              </div>

              <StagedQueue files={files} total={total} onRemove={remove} />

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

              {overLimit && (
                <div className="mt-3 rounded-lg border border-amber-500/25 bg-amber-500/5 p-3">
                  <p
                    className="m-0 text-[11.5px] leading-relaxed"
                    style={{ color: "var(--warning)" }}
                  >
                    Exceeds the 50 MB Global Link limit — hand off directly to Nearby (P2P) with
                    no cloud cap.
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
                <p
                  role="alert"
                  className="mb-0 mt-3 text-[11.5px] leading-relaxed"
                  style={{ color: "var(--danger)" }}
                >
                  {error}
                </p>
              )}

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
