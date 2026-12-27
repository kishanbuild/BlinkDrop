"use client";
import { useState } from "react";
import { motion } from "motion/react";
import { SPRING_SNAPPY } from "@/lib/motion";

const segments = [
  { id: "magic", label: "BLKD", bytes: "4 B", width: "12%", range: [0, 4] as const, role: "Magic bytes (42 4C 4B 44) identify a genuine BlinkDrop envelope before any decryption is attempted." },
  { id: "version", label: "VER", bytes: "1 B", width: "9%", range: [4, 5] as const, role: "Version 0x01 keeps the binary format forward-compatible without silently misreading payloads." },
  { id: "mode", label: "MODE", bytes: "1 B", width: "11%", range: [5, 6] as const, role: "0x01 selects a raw URL-fragment key. 0x02 selects a PBKDF2-SHA256 derived passphrase key." },
  { id: "salt", label: "SALT", bytes: "16 B", width: "18%", range: [6, 22] as const, role: "A CSPRNG salt unique to each passphrase drop. Zeroed in raw fragment-key mode." },
  { id: "iv", label: "IV", bytes: "12 B", width: "15%", range: [22, 34] as const, role: "A fresh 96-bit AES-GCM initialization vector generated for every seal operation." },
  { id: "cipher", label: "CIPHERTEXT + TAG", bytes: "n + 16 B", width: "35%", range: [34, 50] as const, role: "Authenticated ciphertext seals filename, MIME type, and bytes. The 16-byte tag detects single-bit tampering." },
];

function formatHexSlice(bytes: Uint8Array, start: number, end: number): string {
  const slice = bytes.slice(start, Math.min(end, bytes.length));
  if (!slice.length) return "";
  const hex = Array.from(slice, (b) => b.toString(16).padStart(2, "0").toUpperCase()).join(" ");
  return bytes.length > end && start === 34 ? `${hex} …` : hex;
}

export function EnvelopeDiagram({
  expanded = false,
  activeStep = -1,
  bytes,
}: {
  expanded?: boolean;
  activeStep?: number;
  bytes?: Uint8Array;
}) {
  const [selected, setSelected] = useState("cipher");
  const current = segments.find((segment) => segment.id === selected) ?? segments[5]!;
  const hexPreview = bytes ? formatHexSlice(bytes, current.range[0], current.range[1]) : null;

  return (
    <div className={expanded ? "py-4" : ""}>
      <div className="mb-3 flex items-center justify-between gap-2">
        <span className="text-[11px] font-medium text-secondary">BLKD envelope v1</span>
        <span className="numeric text-[10px] text-muted">
          {bytes ? `${bytes.length} bytes sealed` : "34-byte header"}
        </span>
      </div>
      <div className="flex h-12 gap-[3px] rounded-lg border border-hairline bg-canvas p-1" role="tablist" aria-label="BLKD envelope byte map">
        {segments.map((segment, index) => {
          const isSelected = selected === segment.id;
          return (
            <button
              key={segment.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setSelected(segment.id)}
              onMouseEnter={() => setSelected(segment.id)}
              className={`relative min-w-0 overflow-hidden rounded-md border text-[8px] font-mono transition-[border-color,color,background-color,transform] duration-150 ease-[var(--ease-out)] active:scale-[0.97] ${
                isSelected ? "border-hairline-strong text-primary" : "border-hairline text-muted hover:text-secondary"
              } ${activeStep >= index ? "bg-hover" : "bg-surface"}`}
              style={{ width: segment.width }}
            >
              {isSelected && (
                <motion.span
                  layoutId={expanded ? "envelope-lab-underline" : "envelope-underline"}
                  transition={SPRING_SNAPPY}
                  className="absolute inset-x-1 bottom-0 h-px bg-primary"
                />
              )}
              <span className="block truncate px-1">{segment.label}</span>
              <span className="numeric mt-0.5 block text-[7px] opacity-60">{segment.bytes}</span>
            </button>
          );
        })}
      </div>
      <motion.div
        key={current.id}
        initial={{ opacity: 0, y: 3 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.16 }}
        className="mt-3 min-h-[3.25rem]"
      >
        <p className="m-0 text-pretty text-[12px] leading-relaxed text-secondary">{current.role}</p>
        {hexPreview && (
          <p className="numeric mb-0 mt-2 truncate rounded-md border border-hairline bg-canvas px-2.5 py-1.5 text-[10px] text-primary">
            <span className="mr-2 text-muted">{current.label}:</span>
            {hexPreview}
          </p>
        )}
      </motion.div>
    </div>
  );
}
