"use client";
import { useState } from "react";
import { motion } from "motion/react";
import { SPRING_SNAPPY } from "@/lib/motion";

const segments = [
  { id: "magic", label: "BLKD", bytes: "4 B", width: "12%", role: "Magic bytes identify a genuine BlinkDrop envelope before any decryption is attempted." },
  { id: "version", label: "VER", bytes: "1 B", width: "9%", role: "Version 0x01 makes the binary format forward-compatible without silently misreading payloads." },
  { id: "mode", label: "MODE", bytes: "1 B", width: "11%", role: "0x01 selects a raw URL-fragment key. 0x02 selects a PBKDF2-derived passphrase key." },
  { id: "salt", label: "SALT", bytes: "16 B", width: "18%", role: "A CSPRNG salt unique to each passphrase drop. All zeroes for raw fragment-key mode." },
  { id: "iv", label: "IV", bytes: "12 B", width: "15%", role: "A fresh 96-bit AES-GCM initialization vector generated for every seal operation." },
  { id: "cipher", label: "CIPHERTEXT + TAG", bytes: "n + 16 B", width: "35%", role: "Authenticated ciphertext seals the filename, MIME type and bytes. The 16-byte tag detects tampering." },
];

export function EnvelopeDiagram({ expanded = false, activeStep = -1 }: { expanded?: boolean; activeStep?: number }) {
  const [selected, setSelected] = useState("cipher");
  const current = segments.find((segment) => segment.id === selected) ?? segments[5];
  return <div className={expanded ? "py-4" : ""}>
    <div className="mb-3 flex items-center justify-between"><span className="eyebrow">BLKD / ENVELOPE V1</span><span className="numeric text-[10px] text-muted">34-byte header</span></div>
    <div className="flex h-12 gap-[3px] rounded-lg bg-canvas p-1" role="tablist" aria-label="BLKD envelope byte map">
      {segments.map((segment, index) => <button key={segment.id} role="tab" aria-selected={selected === segment.id} onClick={() => setSelected(segment.id)} onMouseEnter={() => setSelected(segment.id)} className={`relative min-w-0 overflow-hidden rounded-md border text-[8px] font-mono transition-colors ${selected === segment.id ? "border-hairline-strong text-primary" : "border-hairline text-muted"} ${activeStep >= index ? "bg-hover" : "bg-surface"}`} style={{ width: segment.width }}>
        {selected === segment.id && <motion.span layoutId="envelope-underline" transition={SPRING_SNAPPY} className="absolute inset-x-1 bottom-0 h-px bg-primary"/>}
        <span className="block truncate px-1">{segment.label}</span><span className="numeric mt-0.5 block text-[7px] opacity-60">{segment.bytes}</span>
      </button>)}
    </div>
    <motion.p key={current?.id} initial={{ opacity: 0, y: 3 }} animate={{ opacity: 1, y: 0 }} className="mt-3 min-h-10 text-pretty text-[11px] leading-relaxed text-secondary">{current?.role}</motion.p>
  </div>;
}
