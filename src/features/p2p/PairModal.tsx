"use client";

import { useCallback, useEffect, useRef, useState, type ChangeEvent, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CameraOff, Check, Copy, ImageUp, RefreshCw, ScanLine, X } from "lucide-react";
import { QrFrame } from "@/components/visuals/QrFrame";
import { SPRING_SMOOTH } from "@/lib/motion";

export function parseRoomCode(raw: string): string | null {
  const trimmed = raw.trim();
  if (/^\d{6}$/.test(trimmed)) return trimmed;
  try {
    const parsed = new URL(trimmed);
    const param = parsed.searchParams.get("room");
    if (param && /^\d{6}$/.test(param)) return param;
  } catch {
    // Not a full URL; fall through to pattern matching.
  }
  const match = trimmed.match(/(?:^|\D)(\d{6})(?:\D|$)/);
  return match?.[1] ?? null;
}

export function ModalFrame({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <motion.div
      className="fixed inset-0 z-[80] grid place-items-end bg-black/55 backdrop-blur-sm md:place-items-center md:p-5"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <motion.section
        role="dialog"
        aria-modal="true"
        aria-label={title}
        drag="y"
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={0.18}
        onDragEnd={(_, info) => {
          if (info.offset.y > 110 || info.velocity.y > 700) onClose();
        }}
        initial={{ opacity: 0, y: 30, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 20 }}
        transition={SPRING_SMOOTH}
        className="max-h-[90dvh] w-full max-w-md overflow-auto rounded-t-2xl border border-hairline bg-elevated p-5 md:rounded-2xl"
      >
        <div className="mb-5 flex items-center justify-between">
          <h2 className="m-0 text-base font-medium">{title}</h2>
          <button type="button" onClick={onClose} className="icon-btn" aria-label="Close">
            <X size={15} />
          </button>
        </div>
        {children}
      </motion.section>
    </motion.div>
  );
}

export function PairModal({
  open,
  onClose,
  room,
  onJoin,
  onCreatePair,
  onLeavePair,
}: {
  open: boolean;
  onClose: () => void;
  room: string;
  onJoin: (code: string) => void;
  onCreatePair: () => string;
  onLeavePair: () => void;
}) {
  const [join, setJoin] = useState("");
  const [scanner, setScanner] = useState(false);
  const [scanStatus, setScanStatus] = useState("");
  const [scanError, setScanError] = useState("");
  const [copied, setCopied] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const activeRef = useRef(false);
  const initializedOpenRef = useRef(false);

  const code = room.startsWith("room_") ? room.slice(5) : "";

  const stopScanner = useCallback(() => {
    activeRef.current = false;
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setScanner(false);
    setScanStatus("");
  }, []);

  // Automatically create and JOIN a 6-digit pairing room when opened from LAN mode,
  // so the device displaying this QR code is actually inside the same room as whoever scans it.
  useEffect(() => {
    if (open && !initializedOpenRef.current) {
      initializedOpenRef.current = true;
      if (!room.startsWith("room_")) {
        onCreatePair();
      }
    }
    if (!open && initializedOpenRef.current) {
      initializedOpenRef.current = false;
      const timer = window.setTimeout(() => {
        stopScanner();
        setScanError("");
        setJoin("");
      }, 0);
      return () => window.clearTimeout(timer);
    }
  }, [open, room, onCreatePair, stopScanner]);

  useEffect(() => () => stopScanner(), [stopScanner]);

  const handleDecoded = useCallback(
    (raw: string) => {
      const parsed = parseRoomCode(raw);
      if (!parsed) {
        setScanError("QR code detected, but it is not a BlinkDrop 6-digit pairing code.");
        return false;
      }
      stopScanner();
      onJoin(parsed);
      onClose();
      return true;
    },
    [onClose, onJoin, stopScanner],
  );

  // Attach MediaStream cleanly once the <video> mounts and decode frames with
  // native BarcodeDetector when available, falling back to jsQR on iOS Safari, Firefox & Linux.
  useEffect(() => {
    if (!scanner || !streamRef.current) return;
    const videoEl = videoRef.current;
    if (!videoEl) return;

    let cancelled = false;
    activeRef.current = true;
    videoEl.srcObject = streamRef.current;
    void videoEl.play().catch(() => {
      if (!cancelled) {
        setScanError("Tap the video or allow camera autoplay to begin scanning.");
      }
    });

    const NativeDetector = (
      window as unknown as {
        BarcodeDetector?: new (options: { formats: string[] }) => {
          detect: (source: CanvasImageSource) => Promise<{ rawValue: string }[]>;
        };
      }
    ).BarcodeDetector;

    const nativeDetector = NativeDetector ? new NativeDetector({ formats: ["qr_code"] }) : null;

    void (async () => {
      const { default: jsQR } = await import("jsqr");
      if (cancelled || !activeRef.current) return;
      setScanStatus(
        nativeDetector
          ? "Point camera at a BlinkDrop QR code"
          : "Point camera at QR code (jsQR compatibility mode)",
      );

      let lastDecodeAt = 0;

      const scanFrame = async () => {
        if (cancelled || !activeRef.current || !videoRef.current) return;
        const vid = videoRef.current;
        const now = performance.now();

        if (vid.readyState >= vid.HAVE_CURRENT_DATA && now - lastDecodeAt >= 110) {
          lastDecodeAt = now;
          let rawValue: string | null = null;

          if (nativeDetector) {
            try {
              const codes = await nativeDetector.detect(vid);
              if (codes[0]?.rawValue) rawValue = codes[0].rawValue;
            } catch {
              // Fall back to jsQR below.
            }
          }

          if (!rawValue && canvasRef.current && vid.videoWidth > 0 && vid.videoHeight > 0) {
            const canvas = canvasRef.current;
            const scale = Math.min(1, 640 / Math.max(vid.videoWidth, vid.videoHeight));
            const width = Math.round(vid.videoWidth * scale);
            const height = Math.round(vid.videoHeight * scale);
            if (canvas.width !== width || canvas.height !== height) {
              canvas.width = width;
              canvas.height = height;
            }
            const ctx = canvas.getContext("2d", { willReadFrequently: true });
            if (ctx) {
              ctx.drawImage(vid, 0, 0, width, height);
              const image = ctx.getImageData(0, 0, width, height);
              const decoded = jsQR(image.data, width, height, { inversionAttempts: "attemptBoth" });
              if (decoded?.data) rawValue = decoded.data;
            }
          }

          if (rawValue && handleDecoded(rawValue)) return;
        }

        rafRef.current = requestAnimationFrame(() => void scanFrame());
      };

      rafRef.current = requestAnimationFrame(() => void scanFrame());
    })();

    return () => {
      cancelled = true;
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [scanner, handleDecoded]);

  const startScanner = async () => {
    setScanError("");
    if (scanner) {
      stopScanner();
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setScanError(
        "Live camera is unavailable here. Use Upload QR image or enter the 6-digit code.",
      );
      return;
    }
    try {
      let mediaStream: MediaStream;
      try {
        mediaStream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 } },
          audio: false,
        });
      } catch {
        mediaStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      }
      streamRef.current = mediaStream;
      setScanner(true);
    } catch {
      setScanError(
        "Camera permission was blocked. Allow camera access, upload a QR photo, or enter the 6-digit code.",
      );
    }
  };

  const scanImageFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setScanError("");
    try {
      const bitmap = await createImageBitmap(file);
      const canvas = document.createElement("canvas");
      const scale = Math.min(1, 1024 / Math.max(bitmap.width, bitmap.height));
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      if (!ctx) throw new Error("Canvas unavailable.");
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const { default: jsQR } = await import("jsqr");
      const decoded = jsQR(imageData.data, canvas.width, canvas.height, {
        inversionAttempts: "attemptBoth",
      });
      if (!decoded?.data) {
        setScanError("No QR code found in that image. Try a clearer photo or enter the code.");
        return;
      }
      handleDecoded(decoded.data);
    } catch {
      setScanError("Could not read that image. Enter the 6-digit code instead.");
    }
  };

  const pairUrl = code ? `${location.origin}/nearby?room=${code}` : "";

  const copyPairLink = async () => {
    if (!pairUrl) return;
    try {
      await navigator.clipboard.writeText(pairUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setScanError("Could not copy automatically. Copy the 6-digit code instead.");
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <ModalFrame title="Pair across networks" onClose={onClose}>
          <div className="text-center">
            <p className="eyebrow">ACTIVE PAIRING ROOM · BOTH DEVICES JOIN THIS CODE</p>
            <p className="numeric mb-0 mt-3 text-4xl font-medium tracking-[.18em] text-primary">
              {code ? `${code.slice(0, 3)} ${code.slice(3)}` : "••• •••"}
            </p>
            {pairUrl && (
              <div className="mt-5">
                <QrFrame value={pairUrl} size={154} showDownload={false} />
              </div>
            )}
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={() => void copyPairLink()}
                disabled={!pairUrl}
                className="btn-secondary min-h-8 px-3 text-[11px]"
              >
                {copied ? <Check size={12} style={{ color: "var(--success)" }} /> : <Copy size={12} />}
                {copied ? "Copied link" : "Copy link"}
              </button>
              <button
                type="button"
                onClick={() => onCreatePair()}
                className="btn-secondary min-h-8 px-3 text-[11px]"
              >
                <RefreshCw size={12} />
                New code
              </button>
              <button
                type="button"
                onClick={() => {
                  stopScanner();
                  onLeavePair();
                  onClose();
                }}
                className="btn-secondary min-h-8 px-3 text-[11px]"
              >
                Wi-Fi room
              </button>
            </div>
            <p className="mt-3 text-[10px] leading-5 text-muted">
              This device is already inside room {code ? `${code.slice(0, 3)} ${code.slice(3)}` : "—"}.
              Scan the QR or enter the code on the other device.
            </p>
          </div>

          <div className="my-5 h-px bg-hairline" />

          <label className="eyebrow" htmlFor="join-room">
            OR ENTER ANOTHER DEVICE&apos;S CODE
          </label>
          <div className="mt-2 flex gap-2">
            <input
              id="join-room"
              value={join}
              onChange={(event) => setJoin(event.target.value.replace(/\D/g, "").slice(0, 6))}
              onKeyDown={(event) => {
                if (event.key === "Enter" && join.length === 6) {
                  stopScanner();
                  onJoin(join);
                  onClose();
                }
              }}
              className="input-well numeric text-center tracking-[.25em]"
              placeholder="482 910"
              inputMode="numeric"
            />
            <button
              type="button"
              disabled={join.length !== 6}
              onClick={() => {
                stopScanner();
                onJoin(join);
                onClose();
              }}
              className="btn-primary"
            >
              Join
            </button>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => void startScanner()}
              className="btn-secondary w-full text-[11px]"
            >
              {scanner ? <CameraOff size={14} /> : <ScanLine size={14} />}
              {scanner ? "Stop camera" : "Scan QR"}
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="btn-secondary w-full text-[11px]"
            >
              <ImageUp size={14} />
              Scan QR image
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(event) => void scanImageFile(event)}
            />
          </div>

          {scanner && (
            <div className="relative mt-3 overflow-hidden rounded-xl border border-hairline bg-canvas">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="aspect-video w-full object-cover"
              />
              <div className="pointer-events-none absolute inset-0 grid place-items-center">
                <div className="h-36 w-36 rounded-2xl border-2 border-[#10b981]/80 shadow-[0_0_0_9999px_rgba(9,9,11,0.42)]" />
              </div>
              {scanStatus && (
                <p className="m-0 border-t border-hairline bg-surface/90 px-3 py-1.5 text-center text-[10px] text-secondary">
                  {scanStatus}
                </p>
              )}
              <canvas ref={canvasRef} className="hidden" />
            </div>
          )}

          {scanError && (
            <p
              role="alert"
              className="mb-0 mt-3 rounded-lg border border-amber-500/25 bg-amber-500/5 p-2.5 text-[10.5px] leading-5 text-secondary"
            >
              {scanError}
            </p>
          )}
        </ModalFrame>
      )}
    </AnimatePresence>
  );
}
