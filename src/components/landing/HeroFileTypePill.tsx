"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { FileCode2, FileImage, FileText, FileVideo2, FolderOpen } from "lucide-react";
import { EASE_OUT_EXPO, SPRING_SNAPPY } from "@/lib/motion";

const HERO_FILE_TYPES = [
  { label: "PDF", icon: FileText, accent: "#fb7185", back: "#4c1d27", front: "#1f1417" },
  { label: "images", icon: FileImage, accent: "#38bdf8", back: "#0f2c3f", front: "#111b24" },
  { label: "videos", icon: FileVideo2, accent: "#fbbf24", back: "#3c2b0e", front: "#1f1a10" },
  { label: "docs", icon: FileText, accent: "#60a5fa", back: "#162a47", front: "#111926" },
  { label: "folder", icon: FolderOpen, accent: "#10b981", back: "#0c3326", front: "#101f19" },
  { label: "code", icon: FileCode2, accent: "#2dd4bf", back: "#0d3230", front: "#101e1d" },
] as const;

export function HeroFileTypePill() {
  const reduced = useReducedMotion();
  const [typeIndex, setTypeIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (reduced || paused) return;
    const timer = window.setInterval(() => {
      setTypeIndex((prev) => (prev + 1) % HERO_FILE_TYPES.length);
    }, 2200);
    return () => window.clearInterval(timer);
  }, [reduced, paused]);

  const active = HERO_FILE_TYPES[typeIndex] ?? HERO_FILE_TYPES[0];
  const ActiveIcon = active.icon;

  return (
    <motion.button
      type="button"
      layout
      transition={SPRING_SNAPPY}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onClick={() => setTypeIndex((prev) => (prev + 1) % HERO_FILE_TYPES.length)}
      aria-label={`File type: ${active.label}. Click to cycle.`}
      className="inline-flex items-center gap-1.5 rounded-full border border-hairline-strong bg-elevated/90 py-1 pl-2 pr-3 align-middle text-primary shadow-[inset_0_1px_0_rgba(255,255,255,.08),0_8px_24px_-12px_rgba(0,0,0,.6)] backdrop-blur-md transition-[border-color,background-color,transform] duration-150 ease-[var(--ease-out)] hover:border-emerald-500/40 active:scale-[0.97] sm:gap-2.5 sm:pl-2.5 sm:pr-4"
    >
      <span
        className="relative inline-flex h-[0.92em] w-[1.12em] shrink-0 items-center justify-center sm:h-[0.96em] sm:w-[1.18em]"
        aria-hidden="true"
      >
        <span
          className="absolute left-[1px] top-[2px] h-[0.76em] w-[0.8em] -rotate-[10deg] rounded-[5px] border border-white/15 shadow-sm transition-colors duration-300 sm:h-[0.78em] sm:w-[0.82em] sm:rounded-[6px]"
          style={{ background: active.back }}
        />
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={active.label}
            initial={reduced ? { opacity: 1 } : { opacity: 0, scale: 0.86, rotate: 0 }}
            animate={{ opacity: 1, scale: 1, rotate: 6 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.86, rotate: 12 }}
            transition={{ duration: reduced ? 0 : 0.2, ease: EASE_OUT_EXPO }}
            className="relative grid h-[0.8em] w-[0.86em] place-items-center rounded-[6px] border border-white/25 shadow-md sm:h-[0.82em] sm:w-[0.88em] sm:rounded-[7px]"
            style={{ background: active.front, color: active.accent }}
          >
            <ActiveIcon
              className="h-[0.48em] w-[0.48em] sm:h-[0.5em] sm:w-[0.5em]"
              strokeWidth={2.1}
            />
          </motion.span>
        </AnimatePresence>
      </span>

      <span className="relative inline-flex overflow-hidden">
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={active.label}
            initial={reduced ? { opacity: 1 } : { opacity: 0, y: "45%", filter: "blur(3px)" }}
            animate={{ opacity: 1, y: "0%", filter: "blur(0px)" }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: "-45%", filter: "blur(3px)" }}
            transition={{ duration: reduced ? 0 : 0.22, ease: EASE_OUT_EXPO }}
            className="inline-block whitespace-nowrap leading-[1.06]"
          >
            {active.label}
          </motion.span>
        </AnimatePresence>
      </span>
    </motion.button>
  );
}
