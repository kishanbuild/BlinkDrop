"use client";

import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useDropzone, FileRejection } from "react-dropzone";
import Confetti from "react-confetti";
import JSZip from "jszip";
import {
  IconKey,
  IconLock,
  IconLockOpen,
  IconShare,
  IconTrash,
  IconUpload,
  IconX,
} from "@tabler/icons-react";
import { cn } from "@/lib/utils";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { ShareResultModal } from "@/components/ShareResultModal";
import { MAX_UPLOAD_BYTES, uploadAndShare, type ShareUploadOutput } from "@/lib/share";

const mainVariant = {
  initial: { x: 0, y: 0 },
  animate: { x: 20, y: -20, opacity: 0.9 },
};

const formatFileSize = (bytes: number): string => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

const secondaryVariant = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
};

interface FileUploadProps {
  onChange?: (files: File[]) => void;
}

export const FileUpload: React.FC<FileUploadProps> = ({ onChange }) => {
  const [files, setFiles] = useState<File[]>([]);
  const [uploadStatus, setUploadStatus] = useState<
    "idle" | "uploading" | "complete" | "error"
  >("idle");
  const [shareResult, setShareResult] = useState<ShareUploadOutput | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [error, setError] = useState<string>("");
  const [encryptEnabled, setEncryptEnabled] = useState<boolean>(true);
  const [usePassphrase, setUsePassphrase] = useState<boolean>(false);
  const [passphrase, setPassphrase] = useState<string>("");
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

  const handleFileChange = (newFiles: File[]) => {
    setFiles((prev) => {
      const next = [...prev, ...newFiles];
      onChange?.(next);
      return next;
    });
    setShareResult(null);
    setIsModalOpen(false);
    setUploadStatus("idle");
    setError("");
  };

  const createZipFile = async (selectedFiles: File[]): Promise<Blob> => {
    const zip = new JSZip();
    for (const file of selectedFiles) {
      const arrayBuffer = await file.arrayBuffer();
      zip.file(file.name, arrayBuffer);
    }
    return zip.generateAsync({ type: "blob" });
  };

  const handleUpload = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      if (files.length === 0) {
        throw new Error("Please select at least one file.");
      }

      if (encryptEnabled && usePassphrase && passphrase.trim().length < 4) {
        throw new Error("Passphrase must be at least 4 characters long.");
      }

      setUploadStatus("uploading");
      setError("");

      let payloadBlob: Blob;
      let targetFilename: string;
      let mimeType: string;

      if (files.length === 1) {
        payloadBlob = files[0];
        targetFilename = files[0].name;
        mimeType = files[0].type || "application/octet-stream";
      } else {
        payloadBlob = await createZipFile(files);
        targetFilename = "blinkdrop-bundle.zip";
        mimeType = "application/zip";
      }

      const result = await uploadAndShare({
        blob: payloadBlob,
        filename: targetFilename,
        mimeType,
        encrypt: encryptEnabled,
        passphrase: encryptEnabled && usePassphrase ? passphrase : undefined,
      });

      setShareResult(result);
      setIsModalOpen(true);
      setUploadStatus("complete");
      setShowConfetti(true);
      setTimeout(() => setShowConfetti(false), 4500);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error uploading file.");
      setUploadStatus("error");
    }
  };

  const removeFile = (index: number) => (e: React.MouseEvent) => {
    e.stopPropagation();
    setFiles((prev) => {
      const next = prev.filter((_, i) => i !== index);
      onChange?.(next);
      if (next.length === 0) {
        setShareResult(null);
        setIsModalOpen(false);
        setUploadStatus("idle");
        setError("");
      }
      return next;
    });
  };

  const clearAll = (e: React.MouseEvent) => {
    e.stopPropagation();
    setFiles([]);
    onChange?.([]);
    setShareResult(null);
    setIsModalOpen(false);
    setUploadStatus("idle");
    setError("");
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    multiple: true,
    noClick: false,
    maxSize: MAX_UPLOAD_BYTES,
    onDrop: handleFileChange,
    onDropRejected: (fileRejections: FileRejection[]) => {
      const msg = fileRejections[0]?.errors[0]?.message || "File rejected (max 50 MB).";
      setError(msg);
    },
  });

  const totalSizeFormatted = formatFileSize(
    files.reduce((acc, file) => acc + file.size, 0)
  );

  return (
    <div className="w-full" {...getRootProps()}>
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

      <motion.div
        whileHover="animate"
        className="p-6 sm:p-10 group/file block rounded-2xl cursor-pointer w-full relative overflow-hidden"
      >
        <input {...getInputProps()} className="hidden" />
        <div className="absolute inset-0 [mask-image:radial-gradient(ellipse_at_center,white,transparent)]">
          <GridPattern />
        </div>

        <div className="flex flex-col items-center justify-center relative z-20">
          <p className="font-sans font-bold text-neutral-200 text-base">
            Upload files
          </p>
          <p className="font-sans font-normal text-neutral-400 text-sm sm:text-base mt-1.5 text-center">
            Drag & drop files here or click to browse (max 50 MB)
          </p>

          <div
            onClick={(e) => e.stopPropagation()}
            className="mt-5 w-full max-w-xl rounded-xl border border-white/10 bg-neutral-950/80 px-4 py-3 backdrop-blur-md"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setEncryptEnabled((v) => !v)}
                className={cn(
                  "inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium border transition-colors",
                  encryptEnabled
                    ? "bg-emerald-500/15 border-emerald-400/40 text-emerald-300"
                    : "bg-neutral-900 border-white/10 text-gray-300 hover:border-white/25"
                )}
              >
                {encryptEnabled ? (
                  <IconLock className="w-3.5 h-3.5" />
                ) : (
                  <IconLockOpen className="w-3.5 h-3.5" />
                )}
                {encryptEnabled
                  ? "AES-256-GCM E2E Encrypted"
                  : "Standard Public Upload"}
              </button>

              {encryptEnabled && (
                <label className="inline-flex items-center gap-2 text-xs text-gray-300 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={usePassphrase}
                    onChange={(e) => setUsePassphrase(e.target.checked)}
                    className="rounded border-white/20 bg-neutral-900 text-blue-500"
                  />
                  Require passphrase
                </label>
              )}
            </div>

            {encryptEnabled && usePassphrase && (
              <div className="mt-3 relative">
                <IconKey className="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  value={passphrase}
                  onChange={(e) => setPassphrase(e.target.value)}
                  placeholder="Enter passphrase (min 4 chars) — never leaves your browser"
                  className="w-full rounded-lg border border-white/10 bg-neutral-900 pl-9 pr-3 py-2 text-xs text-white outline-none focus:border-blue-400"
                />
              </div>
            )}
          </div>

          <div className="relative w-full mt-6 max-w-xl mx-auto">
            {files.length > 0 ? (
              <div onClick={(e) => e.stopPropagation()} className="space-y-3">
                <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
                  {files.map((file, index) => (
                    <motion.div
                      key={`${file.name}-${file.lastModified}-${index}`}
                      className="relative overflow-hidden z-40 bg-neutral-900/95 border border-white/10 flex flex-col items-start justify-start p-3.5 w-full mx-auto rounded-xl shadow-sm"
                    >
                      <div className="flex justify-between w-full items-center gap-3 pr-6">
                        <p className="text-sm font-medium text-neutral-200 truncate">
                          {file.name}
                        </p>
                        <span className="rounded-md px-2 py-0.5 shrink-0 text-xs bg-neutral-800 text-blue-200">
                          {formatFileSize(file.size)}
                        </span>
                      </div>
                      <div className="flex text-xs items-center w-full mt-2 justify-between text-neutral-400">
                        <span className="px-2 py-0.5 rounded bg-neutral-800/80">
                          {file.type || "application/octet-stream"}
                        </span>
                        <span>
                          {new Date(file.lastModified).toLocaleDateString()}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={removeFile(index)}
                        aria-label={`Remove ${file.name}`}
                        className="absolute top-3 right-3 text-gray-400 hover:text-red-400 transition-colors"
                      >
                        <IconX className="w-4 h-4" />
                      </button>
                    </motion.div>
                  ))}
                </div>

                {files.length > 1 && (
                  <div className="p-3 bg-neutral-900/90 border border-white/10 rounded-xl flex items-center justify-between text-xs">
                    <span className="text-neutral-300">
                      {files.length} files · ZIP bundle ({totalSizeFormatted})
                    </span>
                    <button
                      type="button"
                      onClick={clearAll}
                      className="inline-flex items-center gap-1 text-red-400 hover:text-red-300"
                    >
                      <IconTrash className="w-3.5 h-3.5" />
                      Clear
                    </button>
                  </div>
                )}

                <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                  {shareResult ? (
                    <>
                      <button
                        type="button"
                        onClick={() => setIsModalOpen(true)}
                        className="flex-1 inline-flex items-center justify-center gap-2 bg-blue-500 text-black px-4 py-2.5 font-semibold rounded-xl hover:bg-blue-400 transition-colors text-sm"
                      >
                        <IconShare className="w-4 h-4" />
                        View Share Link & QR
                      </button>
                      <button
                        type="button"
                        onClick={clearAll}
                        className="px-4 py-2.5 rounded-xl border border-white/15 bg-neutral-900 text-gray-300 hover:text-white text-sm"
                      >
                        New Drop
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={handleUpload}
                      disabled={uploadStatus === "uploading"}
                      className="w-full bg-blue-500 text-black px-4 py-2.5 font-semibold rounded-xl hover:bg-blue-400 transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                    >
                      {uploadStatus === "uploading"
                        ? encryptEnabled
                          ? "Encrypting & Uploading..."
                          : "Uploading..."
                        : encryptEnabled
                        ? "Encrypt & Generate Link"
                        : "Upload & Generate Link"}
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="py-4">
                <motion.div
                  layoutId="file-upload"
                  variants={mainVariant}
                  transition={{ type: "spring", stiffness: 300, damping: 20 }}
                  className="relative group-hover/file:shadow-2xl z-40 bg-neutral-900 border border-white/10 flex items-center justify-center h-28 w-full max-w-[8rem] mx-auto rounded-xl shadow-[0px_10px_50px_rgba(0,0,0,0.2)]"
                >
                  {isDragActive ? (
                    <motion.p
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="text-blue-300 flex flex-col items-center gap-1 text-xs"
                    >
                      Drop files
                      <IconUpload className="h-4 w-4" />
                    </motion.p>
                  ) : (
                    <IconUpload className="h-5 w-5 text-blue-300" />
                  )}
                </motion.div>
                <motion.div
                  variants={secondaryVariant}
                  className="absolute opacity-0 border border-dashed border-blue-400 inset-4 z-30 bg-transparent flex items-center justify-center h-28 w-full max-w-[8rem] mx-auto rounded-xl pointer-events-none"
                />
              </div>
            )}

            {error && (
              <Alert variant="destructive" className="mt-4 bg-red-950/60 border-red-500/40 text-red-200">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
          </div>
        </div>
      </motion.div>

      <ShareResultModal
        isOpen={isModalOpen && Boolean(shareResult)}
        onClose={() => setIsModalOpen(false)}
        title="Download Ready!"
        shareUrl={shareResult?.shareUrl || ""}
        rawUrl={shareResult?.rawUrl}
        encrypted={shareResult?.encrypted}
        encryptionMode={shareResult?.encryptionMode}
        warning={shareResult?.shortLinkWarning}
      />
    </div>
  );
};

export function GridPattern(): React.ReactElement {
  const columns = 41;
  const rows = 11;
  return (
    <div className="flex bg-neutral-900 flex-shrink-0 flex-wrap justify-center items-center gap-x-px gap-y-px scale-105">
      {Array.from({ length: rows }).map((_, row) =>
        Array.from({ length: columns }).map((_, col) => {
          const index = row * columns + col;
          return (
            <div
              key={`${col}-${row}`}
              className={`w-10 h-10 flex flex-shrink-0 rounded-[2px] ${
                index % 2 === 0
                  ? "bg-neutral-950"
                  : "bg-neutral-950 shadow-[0px_0px_1px_3px_rgba(0,0,0,1)_inset]"
              }`}
            />
          );
        })
      )}
    </div>
  );
}
