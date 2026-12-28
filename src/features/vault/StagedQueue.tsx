"use client";
/* eslint-disable @next/next/no-img-element -- Local blob thumbnails cannot use Next's remote image optimizer. */

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Archive, File, FileImage, FileText, FileVideo2, X } from "lucide-react";
import { formatBytes } from "@/lib/share";
import { EASE_OUT_EXPO, SPRING_SMOOTH } from "@/lib/motion";

export type StagedFile = {
  id: string;
  file: File;
  path: string;
  preview?: string;
};

function FileTypeIcon({ file }: { file: File }) {
  if (file.type.startsWith("image/")) return <FileImage size={15} strokeWidth={1.5} />;
  if (file.type.startsWith("video/")) return <FileVideo2 size={15} strokeWidth={1.5} />;
  if (file.type.startsWith("text/")) return <FileText size={15} strokeWidth={1.5} />;
  return <File size={15} strokeWidth={1.5} />;
}

export function StagedQueue({
  files,
  total,
  onRemove,
}: {
  files: StagedFile[];
  total: number;
  onRemove: (id: string) => void;
}) {
  const reducedMotion = useReducedMotion();
  const isZipBundle = files.length > 1 || files.some((item) => item.path.includes("/"));

  return (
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
            {isZipBundle && (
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
                  onClick={() => onRemove(item.id)}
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
  );
}
