"use client";
import Link from "next/link";
import {
  AnimatePresence,
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import {
  ArrowRight,
  FileCode2,
  FileImage,
  FileText,
  FileVideo2,
  FolderOpen,
  KeyRound,
  Laptop,
  LockKeyhole,
  QrCode,
  Radio,
  Smartphone,
} from "lucide-react";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { BlinkDropMark } from "@/components/visuals/BlinkDropMark";
import { GlobalWorkbench } from "@/features/vault/GlobalWorkbench";
import { WorkspaceBento } from "@/components/WorkspaceBento";
import { EASE_OUT_EXPO, SPRING_SNAPPY } from "@/lib/motion";

const HERO_FILE_TYPES = [
  { label: "PDF", icon: FileText, accent: "#fb7185", back: "#4c1d27", front: "#1f1417" },
  { label: "images", icon: FileImage, accent: "#38bdf8", back: "#0f2c3f", front: "#111b24" },
  { label: "video", icon: FileVideo2, accent: "#fbbf24", back: "#3c2b0e", front: "#1f1a10" },
  { label: "doc", icon: FileText, accent: "#60a5fa", back: "#162a47", front: "#111926" },
  { label: "folder", icon: FolderOpen, accent: "#10b981", back: "#0c3326", front: "#101f19" },
  { label: "code", icon: FileCode2, accent: "#2dd4bf", back: "#0d3230", front: "#101e1d" },
] as const;

type HeroTab = "vault" | "nearby";

function NearbyMiniPreview() {
  const reduced = useReducedMotion();
  return (
    <div className="surface-card overflow-hidden rounded-2xl p-2">
      <div className="relative flex min-h-[416px] flex-col justify-between overflow-hidden rounded-xl border border-hairline bg-canvas p-5 surface-grid">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-2 text-[11.5px] font-medium text-secondary">
            <span className="h-1.5 w-1.5 rounded-full bg-[#10b981] shadow-[0_0_8px_rgba(16,185,129,.8)]" />
            Nearby radar preview
          </span>
          <span className="numeric rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[9.5px] text-[#34d399]">
            DTLS direct
          </span>
        </div>

        {/* Animated orbiting radar */}
        <div className="relative mx-auto my-2 flex h-[236px] w-[236px] items-center justify-center">
          <div className="absolute inset-0 rounded-full border border-hairline" />
          <div className="absolute inset-7 rounded-full border border-hairline-strong/70" />
          <div className="absolute inset-14 rounded-full border border-hairline" />
          {!reduced && <div className="radar-sweep absolute inset-0 rounded-full" />}
          {!reduced && (
            <motion.div
              className="absolute inset-0 rounded-full border border-[#10b981]/35"
              animate={{ scale: [0.45, 1.05], opacity: [0.55, 0] }}
              transition={{ duration: 2.8, repeat: Infinity, ease: "easeOut" }}
            />
          )}

          {/* Self node */}
          <div className="relative z-10 grid h-14 w-14 place-items-center rounded-2xl border border-hairline-strong bg-elevated text-primary shadow-[0_0_32px_-6px_rgba(16,185,129,.45)]">
            <Laptop size={22} strokeWidth={1.5} />
            <span className="absolute -bottom-1 -right-1 h-3 w-3 rounded-full border-2 border-canvas bg-[#10b981]" />
          </div>

          {/* Orbiting phone node */}
          <motion.div
            className="absolute right-2 top-6 z-10 flex flex-col items-center gap-1"
            animate={reduced ? undefined : { y: [0, -5, 0] }}
            transition={{ duration: 3.4, repeat: Infinity, ease: "easeInOut" }}
          >
            <div className="grid h-11 w-11 place-items-center rounded-xl border border-emerald-500/40 bg-surface text-primary shadow-[0_10px_28px_rgba(0,0,0,.55)]">
              <Smartphone size={17} strokeWidth={1.5} />
            </div>
            <span className="numeric rounded bg-surface/90 px-1.5 py-0.5 text-[8.5px] text-[#34d399]">
              LAN · 64 KiB
            </span>
          </motion.div>

          {/* Paired QR badge */}
          <motion.div
            className="absolute bottom-4 left-2 z-10 flex items-center gap-1.5 rounded-lg border border-hairline-strong bg-surface/95 px-2.5 py-1.5 text-[9.5px] text-secondary shadow-lg backdrop-blur-sm"
            animate={reduced ? undefined : { y: [0, 4, 0] }}
            transition={{ duration: 3.8, repeat: Infinity, ease: "easeInOut" }}
          >
            <QrCode size={12} style={{ color: "var(--success)" }} />
            <span className="numeric">6-digit room</span>
          </motion.div>
        </div>

        <div className="flex flex-col gap-2.5">
          <p className="m-0 text-center text-[11.5px] leading-5 text-muted">
            Preview — launch Nearby P2P to discover Wi-Fi peers or pair via QR.
          </p>
          <Link href="/nearby" className="btn-primary group w-full">
            <Radio size={14} strokeWidth={1.7} />
            Launch Nearby P2P
            <ArrowRight
              size={14}
              className="transition-transform duration-150 ease-[var(--ease-out)] group-hover:translate-x-0.5"
            />
          </Link>
        </div>
      </div>
    </div>
  );
}

export function HeroSection() {
  const reduced = useReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const workbenchAnchorRef = useRef<HTMLDivElement>(null);
  const [pulsing, setPulsing] = useState(false);
  const [activeTab, setActiveTab] = useState<HeroTab>("vault");
  const [typeIndex, setTypeIndex] = useState(0);
  const [typePaused, setTypePaused] = useState(false);

  useEffect(() => {
    if (reduced || typePaused) return;
    const timer = window.setInterval(() => {
      setTypeIndex((prev) => (prev + 1) % HERO_FILE_TYPES.length);
    }, 2200);
    return () => window.clearInterval(timer);
  }, [reduced, typePaused]);

  const activeFileType = HERO_FILE_TYPES[typeIndex] ?? HERO_FILE_TYPES[0];
  const ActiveFileIcon = activeFileType.icon;

  const { scrollYProgress } = useScroll({
    target: stageRef,
    offset: ["start 92%", "end start"],
  });
  const scrollY = useTransform(scrollYProgress, [0, 1], [6, -14]);

  // Smooth cursor-tracking spotlight across the entire hero
  const cursorX = useMotionValue(700);
  const cursorY = useMotionValue(260);
  const smoothX = useSpring(cursorX, { stiffness: 120, damping: 24 });
  const smoothY = useSpring(cursorY, { stiffness: 120, damping: 24 });
  const spotlightBg = useMotionTemplate`radial-gradient(520px circle at ${smoothX}px ${smoothY}px, rgba(16, 185, 129, 0.095), transparent 70%)`;

  // Subtle 3D tilt on the right-hand focal vessel
  const rawRotateX = useMotionValue(0);
  const rawRotateY = useMotionValue(0);
  const springRotateX = useSpring(rawRotateX, { stiffness: 160, damping: 24, mass: 0.6 });
  const springRotateY = useSpring(rawRotateY, { stiffness: 160, damping: 24, mass: 0.6 });

  const handleHeroPointer = (event: PointerEvent<HTMLElement>) => {
    if (reduced || event.pointerType !== "mouse" || !sectionRef.current) return;
    const rect = sectionRef.current.getBoundingClientRect();
    cursorX.set(event.clientX - rect.left);
    cursorY.set(event.clientY - rect.top);
  };

  const handleCardPointer = (event: PointerEvent<HTMLDivElement>) => {
    if (reduced || event.pointerType !== "mouse" || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const nx = (event.clientX - rect.left) / rect.width - 0.5;
    const ny = (event.clientY - rect.top) / rect.height - 0.5;
    rawRotateY.set(nx * 2.2);
    rawRotateX.set(-ny * 1.8);
  };

  const handleCardLeave = () => {
    rawRotateX.set(0);
    rawRotateY.set(0);
  };

  const focusWorkbench = () => {
    setActiveTab("vault");
    workbenchAnchorRef.current?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "center" });
    setPulsing(true);
    window.setTimeout(() => setPulsing(false), 1150);
  };

  const enter = (delay: number) =>
    reduced
      ? {}
      : {
          initial: { opacity: 0, y: 14 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.58, delay, ease: EASE_OUT_EXPO },
        };

  return (
    <section
      ref={sectionRef}
      onPointerMove={handleHeroPointer}
      className="relative overflow-hidden px-4 pb-14 pt-6 sm:px-5 sm:pt-10 md:px-8 md:pb-24 md:pt-16 lg:pt-20"
    >
      {/* Atmospheric layered backdrop */}
      <div aria-hidden="true" className="hero-aurora pointer-events-none absolute inset-0 -z-20" />
      <div aria-hidden="true" className="hero-grid-bg pointer-events-none absolute inset-0 -z-10 opacity-90" />
      {!reduced && (
        <motion.div
          aria-hidden="true"
          style={{ background: spotlightBg }}
          className="pointer-events-none absolute inset-0 -z-10 hidden md:block"
        />
      )}

      <div className="mx-auto max-w-6xl">
        <div className="grid items-center gap-7 sm:gap-10 lg:grid-cols-[1.03fr_0.97fr] lg:gap-14">
          {/* Left column: Modern editorial headline, CTAs & live specs */}
          <div className="max-w-[560px] text-left">
            <motion.div {...enter(0)}>
              <Link
                href="/security"
                className="group inline-flex items-center gap-2 rounded-full border border-hairline bg-surface/85 px-2.5 py-1 text-[10.5px] font-medium text-secondary backdrop-blur-sm transition-[border-color,color,transform] duration-150 ease-[var(--ease-out)] hover:border-emerald-500/40 hover:text-primary active:scale-[0.97] sm:px-3 sm:py-1.5 sm:text-[11.5px]"
              >
                <span className="relative flex h-1.5 w-1.5 sm:h-2 sm:w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#10b981] opacity-60" />
                  <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[#10b981] sm:h-2 sm:w-2" />
                </span>
                <span>BLKD v1 · WebRTC DTLS · Zero sign-up</span>
                <ArrowRight
                  size={11}
                  className="text-muted transition-transform duration-150 ease-[var(--ease-out)] group-hover:translate-x-0.5 group-hover:text-[#10b981]"
                />
              </Link>
            </motion.div>

            <motion.h1
              {...enter(0.06)}
              className="m-0 mt-4 text-[clamp(1.85rem,8vw,2.35rem)] font-semibold leading-[1.2] tracking-[-.042em] text-primary sm:mt-6 sm:text-[clamp(2.4rem,4.15vw,3.7rem)] sm:leading-[1.22] sm:tracking-[-.044em]"
            >
              <span className="flex flex-wrap items-center gap-x-2 gap-y-2 sm:gap-x-2.5 sm:gap-y-2.5">
                <span className="headline-fade">Drop</span>
                <motion.button
                  type="button"
                  layout
                  transition={SPRING_SNAPPY}
                  onMouseEnter={() => setTypePaused(true)}
                  onMouseLeave={() => setTypePaused(false)}
                  onClick={() => setTypeIndex((prev) => (prev + 1) % HERO_FILE_TYPES.length)}
                  aria-label={`File type: ${activeFileType.label}. Click to cycle.`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-hairline-strong bg-elevated/90 py-1 pl-2 pr-3 align-middle text-primary shadow-[inset_0_1px_0_rgba(255,255,255,.08),0_8px_24px_-12px_rgba(0,0,0,.6)] backdrop-blur-md transition-[border-color,background-color,transform] duration-150 ease-[var(--ease-out)] hover:border-emerald-500/40 active:scale-[0.97] sm:gap-2.5 sm:pl-2.5 sm:pr-4"
                >
                  {/* Tilted 2-card thumbnail stack inspired by reference */}
                  <span className="relative inline-flex h-[0.92em] w-[1.12em] shrink-0 items-center justify-center sm:h-[0.96em] sm:w-[1.18em]" aria-hidden="true">
                    <span
                      className="absolute left-[1px] top-[2px] h-[0.76em] w-[0.8em] -rotate-[10deg] rounded-[5px] border border-white/15 shadow-sm transition-colors duration-300 sm:h-[0.78em] sm:w-[0.82em] sm:rounded-[6px]"
                      style={{ background: activeFileType.back }}
                    />
                    <AnimatePresence mode="wait" initial={false}>
                      <motion.span
                        key={activeFileType.label}
                        initial={reduced ? { opacity: 1 } : { opacity: 0, scale: 0.86, rotate: 0 }}
                        animate={{ opacity: 1, scale: 1, rotate: 6 }}
                        exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.86, rotate: 12 }}
                        transition={{ duration: reduced ? 0 : 0.2, ease: EASE_OUT_EXPO }}
                        className="relative grid h-[0.8em] w-[0.86em] place-items-center rounded-[6px] border border-white/25 shadow-md sm:h-[0.82em] sm:w-[0.88em] sm:rounded-[7px]"
                        style={{ background: activeFileType.front, color: activeFileType.accent }}
                      >
                        <ActiveFileIcon className="h-[0.48em] w-[0.48em] sm:h-[0.5em] sm:w-[0.5em]" strokeWidth={2.1} />
                      </motion.span>
                    </AnimatePresence>
                  </span>

                  {/* Rotating file-type word */}
                  <span className="relative inline-flex overflow-hidden">
                    <AnimatePresence mode="wait" initial={false}>
                      <motion.span
                        key={activeFileType.label}
                        initial={reduced ? { opacity: 1 } : { opacity: 0, y: "45%", filter: "blur(3px)" }}
                        animate={{ opacity: 1, y: "0%", filter: "blur(0px)" }}
                        exit={reduced ? { opacity: 0 } : { opacity: 0, y: "-45%", filter: "blur(3px)" }}
                        transition={{ duration: reduced ? 0 : 0.22, ease: EASE_OUT_EXPO }}
                        className="inline-block whitespace-nowrap leading-[1.06]"
                      >
                        {activeFileType.label}
                      </motion.span>
                    </AnimatePresence>
                  </span>
                </motion.button>
              </span>

              <span className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-2 sm:mt-2.5 sm:gap-x-2.5 sm:gap-y-2.5">
                <span className="headline-fade">share it in</span>
                <span className="inline-flex items-baseline">
                  <button
                    type="button"
                    onClick={focusWorkbench}
                    className="group inline-flex items-center gap-1.5 rounded-full border border-hairline-strong bg-elevated/90 py-1 pl-2.5 pr-3 align-middle text-primary shadow-[inset_0_1px_0_rgba(255,255,255,.08),0_8px_24px_-12px_rgba(0,0,0,.6)] backdrop-blur-md transition-[border-color,transform] duration-150 ease-[var(--ease-out)] hover:border-emerald-500/45 active:scale-[0.97] sm:gap-2 sm:pl-3 sm:pr-4"
                  >
                    <BlinkDropMark className="h-[0.74em] w-[0.74em] sm:h-[0.76em] sm:w-[0.76em]" />
                    <span className="leading-[1.06]">blink</span>
                  </button>
                  <span className="ml-0.5 leading-none text-[#10b981] sm:ml-1">.</span>
                </span>
              </span>
            </motion.h1>

            <motion.p
              {...enter(0.12)}
              className="mb-0 mt-4 max-w-[480px] text-pretty text-[13.5px] leading-[1.62] text-secondary sm:mt-6 sm:text-[15.5px] sm:leading-7"
            >
              Send files straight across devices over WebRTC, or seal up to 50 MB in your browser
              with AES-256-GCM behind an expiring short link and offline QR code.
            </motion.p>

            <motion.div
              {...enter(0.18)}
              className="mt-5 grid grid-cols-2 gap-2.5 sm:mt-8 sm:flex sm:flex-wrap sm:items-center sm:gap-3"
            >
              <button
                type="button"
                onClick={focusWorkbench}
                className="btn-primary group h-10 w-full justify-center whitespace-nowrap px-3 text-[12.5px] sm:h-11 sm:w-auto sm:px-5 sm:text-[13px]"
              >
                Drop a file
                <ArrowRight
                  size={14}
                  strokeWidth={1.8}
                  className="transition-transform duration-150 ease-[var(--ease-out)] group-hover:translate-x-0.5"
                />
              </button>
              <Link
                href="/nearby"
                className="btn-secondary group h-10 w-full justify-center whitespace-nowrap px-3 text-[12.5px] sm:h-11 sm:w-auto sm:px-5 sm:text-[13px]"
              >
                <Radio size={14} strokeWidth={1.7} className="shrink-0 text-[#10b981]" />
                <span>Nearby P2P</span>
              </Link>
            </motion.div>

            {/* Clean quantitative trust line */}
            <motion.dl
              {...enter(0.24)}
              className="mb-0 mt-6 grid grid-cols-3 gap-3 border-t border-hairline pt-4 sm:mt-10 sm:max-w-[440px] sm:gap-4 sm:pt-6"
            >
              <div>
                <dt className="text-[10.5px] text-muted sm:text-[11px]">Encryption</dt>
                <dd className="numeric m-0 mt-0.5 text-[13.5px] font-semibold text-primary sm:mt-1 sm:text-[15px]">256-bit</dd>
              </div>
              <div>
                <dt className="text-[10.5px] text-muted sm:text-[11px]">Cloud cap</dt>
                <dd className="numeric m-0 mt-0.5 text-[13.5px] font-semibold text-primary sm:mt-1 sm:text-[15px]">50 MB</dd>
              </div>
              <div>
                <dt className="text-[10.5px] text-muted sm:text-[11px]">Direct P2P</dt>
                <dd className="numeric m-0 mt-0.5 text-[13.5px] font-semibold text-[#10b981] sm:mt-1 sm:text-[15px]">Unlimited</dd>
              </div>
            </motion.dl>
          </div>

          {/* Right column: Beam-lit interactive dual-mode focal stage */}
          <motion.div
            ref={stageRef}
            onPointerMove={handleCardPointer}
            onPointerLeave={handleCardLeave}
            initial={reduced ? undefined : { opacity: 0, y: 18, scale: 0.985 }}
            animate={reduced ? undefined : { opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.68, delay: 0.14, ease: EASE_OUT_EXPO }}
            className="relative w-full"
            style={{ perspective: 1400 }}
          >
            {/* Floating ambient badge cleanly positioned away from the tabs */}
            <motion.div
              aria-hidden="true"
              animate={reduced ? undefined : { y: [0, -5, 0] }}
              transition={{ duration: 5.2, repeat: Infinity, ease: "easeInOut" }}
              className="pointer-events-none absolute right-2 top-0.5 z-20 hidden items-center gap-1.5 rounded-full border border-emerald-500/35 bg-canvas/90 px-3 py-1 text-[10.5px] font-medium text-[#34d399] shadow-xl backdrop-blur-md xl:flex"
            >
              <LockKeyhole size={11} />
              AES-256-GCM sealed
            </motion.div>

            <motion.div
              aria-hidden="true"
              animate={reduced ? undefined : { y: [0, 4, 0] }}
              transition={{ duration: 5.8, repeat: Infinity, ease: "easeInOut" }}
              className="pointer-events-none absolute -bottom-4 left-4 z-20 hidden items-center gap-1.5 rounded-full border border-hairline-strong bg-canvas/90 px-3 py-1 text-[10.5px] font-medium text-secondary shadow-xl backdrop-blur-md xl:flex"
            >
              <KeyRound size={11} className="text-[#06b6d4]" />
              <span className="numeric">#k= stays in browser</span>
            </motion.div>

            <motion.div
              ref={workbenchAnchorRef}
              style={
                reduced
                  ? undefined
                  : {
                      y: scrollY,
                      rotateX: springRotateX,
                      rotateY: springRotateY,
                      transformOrigin: "50% 50%",
                    }
              }
              className="space-y-2.5"
            >
              {/* Full-width balanced 50/50 tabs on mobile, left-aligned compact pill on desktop */}
              <div className="flex sm:justify-start">
                <div
                  role="tablist"
                  aria-label="Hero transfer mode"
                  className="grid w-full grid-cols-2 rounded-full border border-hairline bg-surface/90 p-1 backdrop-blur-md sm:inline-flex sm:w-auto"
                >
                  {(
                    [
                      { id: "vault", label: "Encrypted Drop", icon: LockKeyhole },
                      { id: "nearby", label: "Nearby Radar", icon: Radio },
                    ] as const
                  ).map((tab) => {
                    const active = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setActiveTab(tab.id)}
                        className={`relative inline-flex items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-medium transition-colors duration-150 sm:text-[11.5px] ${
                          active ? "text-primary" : "text-muted hover:text-secondary"
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="hero-vessel-tab"
                            transition={SPRING_SNAPPY}
                            className="absolute inset-0 rounded-full border border-hairline-strong bg-elevated"
                          />
                        )}
                        <tab.icon
                          size={12}
                          strokeWidth={1.6}
                          className={`relative ${active ? "text-[#10b981]" : ""}`}
                        />
                        <span className="relative">{tab.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Animated conic beam-framed live vessel */}
              <div className={`beam-frame ${pulsing ? "workbench-pulse" : ""}`}>
                <div className="relative rounded-[calc(1.15rem-1px)] bg-canvas">
                  <AnimatePresence mode="wait" initial={false}>
                    {activeTab === "vault" ? (
                      <motion.div
                        key="vault"
                        initial={reduced ? { opacity: 1 } : { opacity: 0, filter: "blur(3px)", y: 6 }}
                        animate={{ opacity: 1, filter: "blur(0px)", y: 0 }}
                        exit={reduced ? { opacity: 0 } : { opacity: 0, filter: "blur(3px)", y: -6 }}
                        transition={{ duration: reduced ? 0 : 0.2, ease: EASE_OUT_EXPO }}
                      >
                        <GlobalWorkbench embedded />
                      </motion.div>
                    ) : (
                      <motion.div
                        key="nearby"
                        initial={reduced ? { opacity: 1 } : { opacity: 0, filter: "blur(3px)", y: 6 }}
                        animate={{ opacity: 1, filter: "blur(0px)", y: 0 }}
                        exit={reduced ? { opacity: 0 } : { opacity: 0, filter: "blur(3px)", y: -6 }}
                        transition={{ duration: reduced ? 0 : 0.2, ease: EASE_OUT_EXPO }}
                      >
                        <NearbyMiniPreview />
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </motion.div>
          </motion.div>
        </div>

        {/* Rich interactive mini-UI workspace bento */}
        <motion.div {...enter(0.28)}>
          <WorkspaceBento />
        </motion.div>
      </div>
    </section>
  );
}
