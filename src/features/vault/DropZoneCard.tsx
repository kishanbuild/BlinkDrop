"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { UploadCloud } from "lucide-react";
import type { RefObject } from "react";
import { SPRING_SNAPPY } from "@/lib/motion";

export function DropZoneCard({
  fileInput,
  folderInput,
  busy,
  overLimit,
  zoneHover,
  onDragHover,
  onDrop,
  onFilesPicked,
  onFoldersPicked,
}: {
  fileInput: RefObject<HTMLInputElement | null>;
  folderInput: RefObject<HTMLInputElement | null>;
  busy: boolean;
  overLimit: boolean;
  zoneHover: boolean;
  onDragHover: (hover: boolean) => void;
  onDrop: (data: DataTransfer) => void;
  onFilesPicked: (files: FileList | null) => void;
  onFoldersPicked: (files: FileList | null) => void;
}) {
  const reducedMotion = useReducedMotion();

  return (
    <motion.button
      type="button"
      disabled={busy}
      onClick={() => fileInput.current?.click()}
      onDragEnter={(event) => {
        event.preventDefault();
        onDragHover(true);
      }}
      onDragOver={(event) => {
        event.preventDefault();
        onDragHover(true);
      }}
      onDragLeave={() => onDragHover(false)}
      onDrop={(event) => {
        event.preventDefault();
        event.stopPropagation();
        onDrop(event.dataTransfer);
      }}
      animate={reducedMotion ? undefined : { scale: zoneHover ? 1.008 : 1 }}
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
          onFilesPicked(event.target.files);
          event.target.value = "";
        }}
      />
      <input
        ref={folderInput}
        type="file"
        multiple
        className="hidden"
        onChange={(event) => {
          onFoldersPicked(event.target.files);
          event.target.value = "";
        }}
      />

      <motion.span
        animate={
          reducedMotion ? undefined : { y: zoneHover ? -4 : 0, scale: zoneHover ? 1.05 : 1 }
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
  );
}
