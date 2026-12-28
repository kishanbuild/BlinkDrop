"use client";
import Link from "next/link";
import { motion, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform } from "motion/react";
import { ArrowRight, ArrowUpRight, Braces, Code2, Radio, ShieldCheck } from "lucide-react";
import { useRef, useState, type PointerEvent } from "react";
import { GlobalWorkbench } from "@/features/vault/GlobalWorkbench";
import { EASE_OUT_EXPO } from "@/lib/motion";

const studioLinks = [
  {
    href: "/nearby",
    title: "Nearby P2P",
    desc: "Direct WebRTC radar across Wi-Fi or QR code",
    icon: Radio,
  },
  {
    href: "/code-snippets",
    title: "Code Studio",
    desc: "CodeMirror 6 with 12 languages and local sealing",
    icon: Code2,
  },
  {
    href: "/txt-share",
    title: "Markdown Studio",
    desc: "Write, split-preview, and share GFM notes",
    icon: Braces,
  },
  {
    href: "/open",
    title: "Decrypt Viewer",
    desc: "Open a short link or local .blinkdrop offline",
    icon: ShieldCheck,
  },
];

export function HeroSection() {
  const reduced = useReducedMotion();
  const stageRef = useRef<HTMLDivElement>(null);
  const workbenchAnchorRef = useRef<HTMLDivElement>(null);
  const [pulsing, setPulsing] = useState(false);

  const { scrollYProgress } = useScroll({
    target: stageRef,
    offset: ["start 92%", "end start"],
  });
  const scrollY = useTransform(scrollYProgress, [0, 1], [6, -14]);

  const rawRotateX = useMotionValue(0);
  const rawRotateY = useMotionValue(0);
  const springRotateX = useSpring(rawRotateX, { stiffness: 180, damping: 24, mass: 0.6 });
  const springRotateY = useSpring(rawRotateY, { stiffness: 180, damping: 24, mass: 0.6 });

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (reduced || event.pointerType !== "mouse" || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const nx = (event.clientX - rect.left) / rect.width - 0.5;
    const ny = (event.clientY - rect.top) / rect.height - 0.5;
    rawRotateY.set(nx * 1.4);
    rawRotateX.set(-ny * 1.2);
  };

  const handlePointerLeave = () => {
    rawRotateX.set(0);
    rawRotateY.set(0);
  };

  const focusWorkbench = () => {
    workbenchAnchorRef.current?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "center" });
    setPulsing(true);
    window.setTimeout(() => setPulsing(false), 1150);
  };

  const enter = (delay: number) =>
    reduced
      ? {}
      : {
          initial: { opacity: 0, y: 12 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.55, delay, ease: EASE_OUT_EXPO },
        };

  return (
    <section className="relative px-5 pb-16 pt-12 md:px-8 md:pb-20 md:pt-16 lg:pt-20">
      <div className="mx-auto max-w-6xl">
        <div className="grid items-center gap-10 lg:grid-cols-[1.04fr_0.96fr] lg:gap-14">
          {/* Left column: Copy & primary actions */}
          <div className="max-w-[560px] text-left">
            <motion.h1
              {...enter(0)}
              className="m-0 text-balance text-[clamp(2.45rem,4.7vw,4.15rem)] font-medium leading-[1.03] tracking-[-.05em] text-primary"
            >
              Share directly or drop encrypted.{" "}
              <span className="text-secondary">No sign-up required.</span>
            </motion.h1>

            <motion.p
              {...enter(0.06)}
              className="mb-0 mt-5 max-w-[490px] text-pretty text-[14.5px] leading-7 text-secondary md:text-[15.5px]"
            >
              Move files device-to-device over WebRTC, or seal up to 50 MB in your browser with
              AES-256-GCM behind an expiring link and offline QR code.
            </motion.p>

            <motion.div
              {...enter(0.12)}
              className="mt-7 flex flex-wrap items-center gap-2.5"
            >
              <button type="button" onClick={focusWorkbench} className="btn-primary group">
                Drop a file
                <ArrowRight
                  size={14}
                  strokeWidth={1.75}
                  className="transition-transform duration-150 ease-[var(--ease-out)] group-hover:translate-x-0.5"
                />
              </button>
              <Link href="/nearby" className="btn-secondary">
                <Radio size={14} strokeWidth={1.6} />
                Open Nearby P2P
              </Link>
            </motion.div>

            <motion.p
              {...enter(0.18)}
              className="mb-0 mt-6 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-muted"
            >
              <span>No account</span>
              <span aria-hidden="true" className="text-hairline-strong">·</span>
              <span>50 MB encrypted vault</span>
              <span aria-hidden="true" className="text-hairline-strong">·</span>
              <span>Unlimited P2P</span>
            </motion.p>
          </div>

          {/* Right column: Minimal interactive upload workbench */}
          <motion.div
            ref={stageRef}
            onPointerMove={handlePointerMove}
            onPointerLeave={handlePointerLeave}
            initial={reduced ? undefined : { opacity: 0, y: 16, scale: 0.985 }}
            animate={reduced ? undefined : { opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.62, delay: 0.12, ease: EASE_OUT_EXPO }}
            className="w-full"
            style={{ perspective: 1400 }}
          >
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
              className={`rounded-2xl ${pulsing ? "workbench-pulse" : ""}`}
            >
              <GlobalWorkbench embedded />
            </motion.div>
          </motion.div>
        </div>

        {/* Full-width workspace launch strip */}
        <motion.nav
          {...enter(0.24)}
          aria-label="Other BlinkDrop workspaces"
          className="mt-12 lg:mt-16"
        >
          <div className="grid gap-px overflow-hidden rounded-2xl border border-hairline bg-hairline sm:grid-cols-2 lg:grid-cols-4">
            {studioLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="group flex items-start justify-between gap-3 bg-surface p-4 transition-[background-color,transform] duration-150 ease-[var(--ease-out)] hover:bg-hover active:scale-[0.99]"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-[12px] font-medium text-primary">
                    <item.icon
                      size={13}
                      strokeWidth={1.6}
                      className="text-muted transition-colors duration-150 group-hover:text-primary"
                    />
                    <span>{item.title}</span>
                  </div>
                  <p className="mb-0 mt-1.5 text-[11px] leading-5 text-muted">{item.desc}</p>
                </div>
                <ArrowUpRight
                  size={13}
                  className="mt-0.5 shrink-0 text-muted transition-[transform,color] duration-150 ease-[var(--ease-out)] group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary"
                />
              </Link>
            ))}
          </div>
        </motion.nav>
      </div>
    </section>
  );
}
