"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { SPRING_SMOOTH } from "@/lib/motion";

export function GlobalDropOverlay({
  label,
  onDrop,
}: {
  label: string;
  onDrop: (data: DataTransfer) => void;
}) {
  const [visible, setVisible] = useState(false);
  const depth = useRef(0);

  useEffect(() => {
    const hasFiles = (event: DragEvent) =>
      Array.from(event.dataTransfer?.types || []).includes("Files");

    const enter = (event: DragEvent) => {
      if (!hasFiles(event)) return;
      event.preventDefault();
      depth.current += 1;
      setVisible(true);
    };
    const over = (event: DragEvent) => {
      if (hasFiles(event)) event.preventDefault();
    };
    const leave = (event: DragEvent) => {
      if (!hasFiles(event)) return;
      depth.current = Math.max(0, depth.current - 1);
      if (!depth.current) setVisible(false);
    };
    const drop = (event: DragEvent) => {
      if (!hasFiles(event)) return;
      event.preventDefault();
      depth.current = 0;
      setVisible(false);
      if (event.dataTransfer) onDrop(event.dataTransfer);
    };

    window.addEventListener("dragenter", enter);
    window.addEventListener("dragover", over);
    window.addEventListener("dragleave", leave);
    window.addEventListener("drop", drop);
    return () => {
      window.removeEventListener("dragenter", enter);
      window.removeEventListener("dragover", over);
      window.removeEventListener("dragleave", leave);
      window.removeEventListener("drop", drop);
    };
  }, [onDrop]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[70] grid place-items-center bg-canvas/70 p-5 backdrop-blur-md"
        >
          <motion.div
            initial={{ scale: 0.96, clipPath: "inset(8% 8% 8% 8% round 24px)" }}
            animate={{ scale: 1, clipPath: "inset(0% 0% 0% 0% round 20px)" }}
            exit={{ scale: 0.98, opacity: 0 }}
            transition={SPRING_SMOOTH}
            className="relative grid h-full w-full place-items-center rounded-2xl border border-dashed border-hairline-strong"
          >
            <div className="text-center">
              <div className="relative mx-auto mb-7 h-28 w-28">
                <span className="radar-pulse absolute inset-0 rounded-full border border-hairline-strong" />
                <span className="radar-pulse absolute inset-3 rounded-full border border-hairline-strong [animation-delay:.7s]" />
                <span className="absolute inset-8 rounded-full border border-hairline-strong bg-elevated" />
              </div>
              <p className="m-0 text-balance text-lg font-medium tracking-tight">{label}</p>
              <p className="mt-2 text-[11px] text-muted">
                Release anywhere · source files stay local until you confirm
              </p>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
