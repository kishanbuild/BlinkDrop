"use client";
import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";

const stroke = "var(--text-secondary)";

export function P2pBridgeIllustration() {
  const reduced = useReducedMotion();
  return (
    <svg viewBox="0 0 480 300" className="h-full w-full" fill="none" aria-label="Two devices connected directly without a cloud">
      <path d="M164 150h48V98h56v52h48" stroke="var(--hairline-strong)" strokeWidth="1.25" />
      <motion.path
        d="M164 150h48V98h56v52h48"
        stroke={stroke}
        strokeWidth="1.25"
        initial={reduced ? { pathLength: 1 } : { pathLength: 0 }}
        whileInView={{ pathLength: 1 }}
        viewport={{ once: true }}
        transition={{ duration: reduced ? 0 : 0.9, ease: [0.23, 1, 0.32, 1] }}
      />
      <g stroke={stroke} strokeWidth="1.25">
        <rect x="74" y="102" width="90" height="98" rx="9" fill="var(--surface)" />
        <path d="M83 114h72M83 186h72" opacity=".6" />
        <rect x="316" y="92" width="90" height="116" rx="16" fill="var(--surface)" />
        <path d="M350 101h22M352 196h18" opacity=".6" />
      </g>
      <circle cx="240" cy="98" r="4" fill="var(--success)" />
      {!reduced && (
        <>
          <motion.circle
            r="3"
            fill="var(--text-primary)"
            animate={{ cx: [164, 212, 212, 268, 268, 316], cy: [150, 150, 98, 98, 150, 150], opacity: [0, 1, 1, 1, 1, 0] }}
            transition={{ duration: 2.8, repeat: Infinity, ease: "linear" }}
          />
          <motion.circle
            r="2.5"
            fill="var(--success)"
            animate={{ cx: [316, 268, 268, 212, 212, 164], cy: [150, 150, 98, 98, 150, 150], opacity: [0, 0.85, 0.85, 0.85, 0.85, 0] }}
            transition={{ duration: 2.8, delay: 1.4, repeat: Infinity, ease: "linear" }}
          />
        </>
      )}
      <g opacity=".35" stroke={stroke} strokeWidth="1" strokeDasharray="3 4">
        <path d="M220 236c0-16 40-16 40 0-20 14-20 14-40 0Z" />
        <path d="M228 235v-12m12 12v-12" />
      </g>
      <text x="240" y="272" textAnchor="middle" fill="var(--text-muted)" fontSize="9.5" fontFamily="var(--font-geist-mono)">
        No cloud in the data path
      </text>
    </svg>
  );
}

export function SealIllustration() {
  const [sealed, setSealed] = useState(false);
  const reduced = useReducedMotion();

  return (
    <button
      type="button"
      onClick={() => setSealed((prev) => !prev)}
      onPointerEnter={(e) => { if (e.pointerType === "mouse") setSealed(true); }}
      onPointerLeave={(e) => { if (e.pointerType === "mouse") setSealed(false); }}
      className="block h-full w-full cursor-pointer text-left outline-none focus-visible:ring-1 focus-visible:ring-primary"
      aria-pressed={sealed}
      aria-label="Toggle local encryption preview"
    >
      <svg viewBox="0 0 480 300" className="h-full w-full" fill="none">
        <path d="M238 52v192" stroke="var(--hairline-strong)" strokeDasharray="3 5" />
        <path d="M228 64h20v168h-20" stroke="var(--hairline-strong)" />
        <motion.g
          animate={{ x: sealed ? 116 : 0 }}
          transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 260, damping: 28, mass: 0.9 }}
        >
          <rect x="64" y="82" width="148" height="136" rx="10" fill="var(--surface)" stroke={sealed ? "var(--success)" : stroke} strokeWidth="1.25" />
          <motion.g animate={{ opacity: sealed ? 0 : 1 }} transition={{ duration: reduced ? 0 : 0.16 }}>
            <path d="M82 108h78M82 127h110M82 146h88M82 165h104M82 184h60" stroke={stroke} strokeWidth="2.5" strokeLinecap="round" opacity=".55" />
            <text x="82" y="99" fill="var(--text-primary)" fontSize="10" fontFamily="var(--font-geist-mono)">secret.env</text>
          </motion.g>
          <motion.g animate={{ opacity: sealed ? 1 : 0 }} transition={{ duration: reduced ? 0 : 0.18 }}>
            <text x="82" y="99" fill="var(--success)" fontSize="10" fontFamily="var(--font-geist-mono)">BLKD v1</text>
            {["A9 4F 11 08", "88 B2 0C E4", "F1 7D 32 9A", "04 AE 9B C1", "6C D0 1A 7F"].map((row, idx) => (
              <text key={row} x="82" y={122 + idx * 19} fill="var(--text-muted)" fontSize="9.5" fontFamily="var(--font-geist-mono)">{row}</text>
            ))}
          </motion.g>
        </motion.g>
        <g opacity={sealed ? 0.25 : 0.72}>
          <rect x="275" y="82" width="140" height="136" rx="10" fill="var(--canvas)" stroke="var(--hairline-strong)" strokeDasharray="3 3" />
          <text x="345" y="153" textAnchor="middle" fill="var(--text-muted)" fontSize="9" fontFamily="var(--font-geist-mono)">VAULT</text>
        </g>
        <text x="238" y="272" textAnchor="middle" fill="var(--text-muted)" fontSize="9.5" fontFamily="var(--font-geist-mono)">
          {sealed ? "Sealed locally — tap or leave to reset" : "Hover or tap to seal before upload"}
        </text>
      </svg>
    </button>
  );
}

export function LinkQrIllustration() {
  const reduced = useReducedMotion();
  const qrCells: { x: number; y: number }[] = [];
  for (let row = 0; row < 9; row += 1) {
    for (let col = 0; col < 9; col += 1) {
      const inFinder =
        (row < 3 && col < 3) || (row < 3 && col > 5) || (row > 5 && col < 3);
      if (!inFinder && ((row * 7 + col * 11) % 3 !== 0)) {
        qrCells.push({ x: col, y: row });
      }
    }
  }
  return (
    <svg viewBox="0 0 480 300" className="h-full w-full" fill="none" aria-label="A QR code and link separated by a browser-server trust boundary">
      <g transform="translate(56 72)">
        <rect width="144" height="144" rx="14" fill="var(--surface)" stroke={stroke} strokeWidth="1.25" />
        {/* Crisp QR finder eyes */}
        {([[18, 18], [94, 18], [18, 94]] as const).map(([fx, fy]) => (
          <g key={`${fx}-${fy}`}>
            <rect x={fx} y={fy} width="32" height="32" rx="5" stroke="var(--text-primary)" strokeWidth="2.4" fill="none" />
            <rect x={fx + 9} y={fy + 9} width="14" height="14" rx="2.5" fill="var(--text-primary)" />
          </g>
        ))}
        {/* Data modules strictly bounded inside the 144x144 card */}
        {qrCells.map(({ x, y }) => (
          <rect
            key={`${x}-${y}`}
            x={18 + x * 12.2}
            y={18 + y * 12.2}
            width="8"
            height="8"
            rx="1.8"
            fill={stroke}
            opacity=".72"
          />
        ))}
      </g>
      <path d="M270 54v192" stroke="var(--hairline-strong)" strokeDasharray="3 5" />
      <text x="234" y="42" fill="var(--text-muted)" fontSize="9" fontFamily="var(--font-geist-mono)">BROWSER</text>
      <text x="284" y="42" fill="var(--text-muted)" fontSize="9" fontFamily="var(--font-geist-mono)">SERVER</text>
      <rect x="292" y="120" width="142" height="48" rx="24" fill="var(--surface)" stroke={stroke} strokeWidth="1.25" />
      <text x="311" y="148" fill="var(--text-secondary)" fontSize="10" fontFamily="var(--font-geist-mono)">/aB3xY9z#k=…</text>
      <path d="M201 144h67" stroke={stroke} strokeWidth="1.25" />
      {!reduced && (
        <motion.circle
          cy="144"
          r="3"
          fill="var(--success)"
          animate={{ cx: [204, 260, 260], opacity: [0, 1, 0] }}
          transition={{ duration: 2.2, repeat: Infinity }}
        />
      )}
      <path d="M262 134v20" stroke="var(--warning)" strokeWidth="1.8" strokeLinecap="round" />
      <text x="240" y="272" textAnchor="middle" fill="var(--text-muted)" fontSize="9.5" fontFamily="var(--font-geist-mono)">
        Fragments stop at the browser boundary
      </text>
    </svg>
  );
}

export function DecryptIllustration() {
  const reduced = useReducedMotion();
  return (
    <svg viewBox="0 0 480 300" className="h-full w-full" fill="none" aria-label="Ciphertext decrypts into readable lines with verification">
      <rect x="65" y="52" width="350" height="196" rx="12" fill="var(--surface)" stroke={stroke} strokeWidth="1.25" />
      <path d="M65 82h350" stroke="var(--hairline-strong)" />
      <circle cx="84" cy="67" r="3" fill="var(--success)" />
      <path d="M98 67h64" stroke="var(--hairline-strong)" />
      <g transform="translate(240 154) rotate(-90)">
        <circle r="43" stroke="var(--hairline)" strokeWidth="4" />
        <motion.circle
          r="43"
          stroke="var(--success)"
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray="270"
          initial={reduced ? { strokeDashoffset: 0 } : { strokeDashoffset: 270 }}
          whileInView={{ strokeDashoffset: 0 }}
          viewport={{ once: true }}
          transition={{ duration: reduced ? 0 : 1.15, ease: [0.23, 1, 0.32, 1] }}
        />
      </g>
      <motion.g
        initial={reduced ? { opacity: 1 } : { opacity: 0 }}
        whileInView={{ opacity: 1 }}
        viewport={{ once: true }}
        transition={{ delay: reduced ? 0 : 0.45, duration: reduced ? 0 : 0.3 }}
      >
        <path d="M98 118h62M98 140h78M98 162h48M98 184h70M98 206h83" stroke={stroke} strokeWidth="2.5" strokeLinecap="round" opacity=".55" />
        <path d="m226 153 10 10 20-23" stroke="var(--success)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        <text x="318" y="150" fill="var(--text-muted)" fontSize="9" fontFamily="var(--font-geist-mono)">AUTH TAG</text>
        <text x="318" y="166" fill="var(--success)" fontSize="9" fontFamily="var(--font-geist-mono)">VERIFIED</text>
      </motion.g>
      <text x="240" y="272" textAnchor="middle" fill="var(--text-muted)" fontSize="9.5" fontFamily="var(--font-geist-mono)">
        Decrypt and verify before render
      </text>
    </svg>
  );
}
