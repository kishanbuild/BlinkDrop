"use client";
import { AnimatePresence, motion } from "motion/react";
import { X } from "lucide-react";
import { CopyButton } from "@/components/ui/Controls";
import { QrFrame } from "@/components/visuals/QrFrame";
import type { SealedDrop } from "@/features/vault/uploader";
import { SPRING_SMOOTH } from "@/lib/motion";

export function SharePopover({ result, onClose }: { result: SealedDrop | null; onClose: () => void }) {
  return <AnimatePresence>{result && <motion.aside initial={{ opacity: 0, y: 14, scale: .97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 10, scale: .97 }} transition={SPRING_SMOOTH} className="fixed bottom-[calc(76px+env(safe-area-inset-bottom))] right-3 z-50 w-[calc(100%-24px)] max-w-[330px] rounded-2xl border border-hairline bg-elevated p-4 shadow-2xl md:bottom-5 md:right-5" aria-label="Share link ready"><div className="flex items-center justify-between"><div><p className="eyebrow" style={{ color: "var(--success)" }}>SEALED & READY</p><p className="m-0 mt-1 text-[12px] text-secondary">Key and QR remain in this browser.</p></div><button onClick={onClose} className="icon-btn" aria-label="Close share card"><X size={14}/></button></div><div className="mt-4 text-center"><QrFrame value={result.shortUrl} size={145} showDownload={false}/></div><p className="numeric mt-3 truncate rounded-lg border border-hairline bg-canvas p-2 text-[9px] text-muted" title={result.shortUrl}>{result.shortUrl}</p><CopyButton value={result.shortUrl} className="mt-2 w-full"/></motion.aside>}</AnimatePresence>;
}
