"use client";

import { Check, Copy } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState, type ReactNode } from "react";
import { SPRING_SNAPPY, triggerHaptic } from "@/lib/motion";

export function Switch({
  checked,
  onChange,
  label,
  disabled = false,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => {
        onChange(!checked);
        triggerHaptic("light");
      }}
      className={`relative h-5 w-9 shrink-0 rounded-full border transition-[background-color,border-color,transform] duration-150 ease-[var(--ease-out)] active:scale-[0.95] ${
        checked
          ? "border-primary bg-primary"
          : "border-hairline-strong bg-elevated"
      } ${disabled ? "opacity-40" : ""}`}
    >
      <motion.span
        layout
        transition={SPRING_SNAPPY}
        className={`absolute top-[2px] h-3.5 w-3.5 rounded-full ${
          checked ? "left-[18px] bg-canvas" : "left-[2px] bg-secondary"
        }`}
      />
    </button>
  );
}

export function CopyButton({
  value,
  label = "Copy link",
  className = "",
}: {
  value: string;
  label?: string;
  className?: string;
}) {
  const [state, setState] = useState<"idle" | "copied" | "error">("idle");

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setState("copied");
      triggerHaptic("success");
    } catch {
      setState("error");
      triggerHaptic("error");
    }
    window.setTimeout(() => setState("idle"), 1800);
  };

  return (
    <button
      type="button"
      onClick={() => void copy()}
      className={`btn-secondary ${className}`}
      aria-label={
        state === "copied" ? "Copied" : state === "error" ? "Copy failed" : label
      }
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={state}
          initial={{ opacity: 0, scale: 0.92, filter: "blur(2px)" }}
          animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
          exit={{ opacity: 0, scale: 0.92, filter: "blur(2px)" }}
          transition={{ duration: 0.14 }}
          className="inline-flex items-center gap-2"
        >
          {state === "copied" ? (
            <Check size={14} strokeWidth={1.8} style={{ color: "var(--success)" }} />
          ) : (
            <Copy size={14} strokeWidth={1.5} />
          )}
          {state === "copied" ? "Copied" : state === "error" ? "Copy failed" : label}
        </motion.span>
      </AnimatePresence>
    </button>
  );
}

export function Tooltip({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <span className="group/tooltip relative inline-flex">
      {children}
      <span
        role="tooltip"
        className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-2 origin-bottom -translate-x-1/2 translate-y-1 scale-[0.96] whitespace-nowrap rounded-md border border-hairline bg-elevated px-2 py-1 text-[10px] text-primary opacity-0 shadow-sm transition-[opacity,transform] delay-150 duration-150 ease-[var(--ease-out)] [@media(hover:hover)_and_(pointer:fine)]:group-hover/tooltip:translate-y-0 [@media(hover:hover)_and_(pointer:fine)]:group-hover/tooltip:scale-100 [@media(hover:hover)_and_(pointer:fine)]:group-hover/tooltip:opacity-100"
      >
        {label}
      </span>
    </span>
  );
}

export function CheckDraw({ size = 34 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 36 36" fill="none" aria-hidden="true">
      <motion.circle
        cx="18"
        cy="18"
        r="16.5"
        stroke="var(--success)"
        strokeWidth="1.2"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
      />
      <motion.path
        d="m10.5 18.5 5 5 10-11"
        stroke="var(--success)"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ delay: 0.12, duration: 0.45 }}
      />
    </svg>
  );
}
