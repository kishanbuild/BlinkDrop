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
import { ArrowRight, KeyRound, Laptop, LockKeyhole, QrCode, Radio, Smartphone } from "lucide-react";
import { useRef, useState, type PointerEvent } from "react";
import { GlobalWorkbench } from "@/features/vault/GlobalWorkbench";
import { WorkspaceBento } from "@/components/WorkspaceBento";
import { EASE_OUT_EXPO, SPRING_SNAPPY } from "@/lib/motion";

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
      className="relative overflow-hidden px-5 pb-16 pt-12 md:px-8 md:pb-24 md:pt-16 lg:pt-20"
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
        <div className="grid items-center gap-12 lg:grid-cols-[1.03fr_0.97fr] lg:gap-14">
          {/* Left column: Modern editorial headline, CTAs & live specs */}
          <div className="max-w-[560px] text-left">
            <motion.div {...enter(0)}>
              <Link
                href="/security"
                className="group inline-flex items-center gap-2 rounded-full border border-hairline bg-surface/85 px-3 py-1.5 text-[11.5px] font-medium text-secondary backdrop-blur-sm transition-[border-color,color,transform] duration-150 ease-[var(--ease-out)] hover:border-emerald-500/40 hover:text-primary active:scale-[0.97]"
              >
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#10b981] opacity-60" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-[#10b981]" />
                </span>
                <span>BLKD v1 · WebRTC DTLS · Zero sign-up</span>
                <ArrowRight
                  size={12}
                  className="text-muted transition-transform duration-150 ease-[var(--ease-out)] group-hover:translate-x-0.5 group-hover:text-[#10b981]"
                />
              </Link>
            </motion.div>

            <motion.h1
              {...enter(0.06)}
              className="m-0 mt-6 text-balance text-[clamp(2.75rem,5.3vw,4.65rem)] font-semibold leading-[1.01] tracking-[-.052em]"
            >
              <span className="headline-fade block">Drop files</span>
              <span className="block text-primary">
                in a{" "}
                <span className="relative inline-block text-[#10b981]">
                  blink
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-1 h-[2px] rounded-full bg-gradient-to-r from-[#10b981] via-[#34d399] to-transparent opacity-70"
                  />
                </span>
                .
              </span>
            </motion.h1>

            <motion.p
              {...enter(0.12)}
              className="mb-0 mt-6 max-w-[480px] text-pretty text-[15px] leading-7 text-secondary md:text-[16px]"
            >
              Send files straight across devices over WebRTC, or seal up to 50 MB in your browser
              with AES-256-GCM behind an expiring short link and offline QR code.
            </motion.p>

            <motion.div
              {...enter(0.18)}
              className="mt-8 flex flex-wrap items-center gap-3"
            >
              <button type="button" onClick={focusWorkbench} className="btn-primary group h-11 px-5">
                Drop a file
                <ArrowRight
                  size={14}
                  strokeWidth={1.8}
                  className="transition-transform duration-150 ease-[var(--ease-out)] group-hover:translate-x-0.5"
                />
              </button>
              <Link href="/nearby" className="btn-secondary group h-11 px-5">
                <Radio size={14} strokeWidth={1.7} className="text-[#10b981]" />
                Open Nearby P2P
              </Link>
            </motion.div>

            {/* Clean quantitative trust line */}
            <motion.dl
              {...enter(0.24)}
              className="mb-0 mt-10 grid max-w-[440px] grid-cols-3 gap-4 border-t border-hairline pt-6"
            >
              <div>
                <dt className="text-[11px] text-muted">Encryption</dt>
                <dd className="numeric m-0 mt-1 text-[15px] font-semibold text-primary">256-bit</dd>
              </div>
              <div>
                <dt className="text-[11px] text-muted">Cloud cap</dt>
                <dd className="numeric m-0 mt-1 text-[15px] font-semibold text-primary">50 MB</dd>
              </div>
              <div>
                <dt className="text-[11px] text-muted">Direct P2P</dt>
                <dd className="numeric m-0 mt-1 text-[15px] font-semibold text-[#10b981]">Unlimited</dd>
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
              {/* Crisp inline mode switcher aligned left so top-right badge has open space */}
              <div className="flex justify-center lg:justify-start">
                <div
                  role="tablist"
                  aria-label="Hero transfer mode"
                  className="inline-flex rounded-full border border-hairline bg-surface/90 p-1 backdrop-blur-md"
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
                        className={`relative inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11.5px] font-medium transition-colors duration-150 ${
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
