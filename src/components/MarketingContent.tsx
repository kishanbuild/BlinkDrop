"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  KeyRound,
  Laptop,
  LockKeyhole,
  Radio,
  Smartphone,
} from "lucide-react";
import { useRef, useState, type ReactNode } from "react";
import { BlueprintFrame } from "@/components/visuals/BlueprintFrame";
import { SpotlightCard } from "@/components/visuals/SpotlightCard";
import {
  DecryptIllustration,
  LinkQrIllustration,
  P2pBridgeIllustration,
  SealIllustration,
} from "@/components/visuals/BentoIllustrations";
import { EASE_OUT_EXPO } from "@/lib/motion";
import { howToSteps } from "@/data/how-to";
import { homeFaqs } from "@/data/faqs";

const TrustRouteExplorer = dynamic(
  () => import("@/components/TrustRouteExplorer").then((mod) => mod.TrustRouteExplorer),
  {
    loading: () => (
      <section className="border-t border-hairline px-5 py-24 md:px-8">
        <div className="mx-auto h-[420px] max-w-6xl animate-pulse rounded-2xl bg-surface/60" />
      </section>
    ),
  },
);

const LiveSealLab = dynamic(
  () => import("@/components/LiveSealLab").then((mod) => mod.LiveSealLab),
  {
    loading: () => (
      <section className="border-t border-hairline px-5 py-24 md:px-8">
        <div className="mx-auto h-[380px] max-w-6xl animate-pulse rounded-2xl bg-surface/60" />
      </section>
    ),
  },
);

type BentoCell = {
  title: string;
  badge: string;
  copy: string;
  art: ReactNode;
  span: string;
  artClass: string;
  accent?: boolean;
  chips?: string[];
  href?: string;
  linkLabel?: string;
};

const BENTO_CELLS: BentoCell[] = [
  {
    title: "Nearby P2P",
    badge: "DTLS · Direct",
    copy: "WebRTC DataChannels move the actual bytes device to device. Public STUN aids discovery; optional TURN is labeled honestly when relayed.",
    art: <P2pBridgeIllustration />,
    span: "md:col-span-3 lg:col-span-7",
    artClass: "h-[230px] sm:h-[250px]",
    accent: true,
    chips: ["64 KiB chunks", "ACK recovery", "No cloud cap"],
    href: "/nearby",
    linkLabel: "Open radar",
  },
  {
    title: "Seal locally",
    badge: "Interactive",
    copy: "Filenames, MIME types, and payload bytes enter one authenticated BLKD envelope before any upload begins.",
    art: <SealIllustration />,
    span: "md:col-span-3 lg:col-span-5",
    artClass: "h-[230px] sm:h-[250px]",
    chips: ["BLKD v1", "AES-256-GCM"],
  },
  {
    title: "Link, code & QR",
    badge: "Offline QR",
    copy: "Short links cross devices. The AES key stays after #k=, and QR generation runs locally in your browser.",
    art: <LinkQrIllustration />,
    span: "md:col-span-3 lg:col-span-5",
    artClass: "h-[220px] sm:h-[240px]",
    chips: ["6-digit pickup", "#k= fragment"],
  },
  {
    title: "Decrypt & verify",
    badge: "Zero-knowledge",
    copy: "AES-GCM verifies the authentication tag before BlinkDrop renders text, media, Markdown, or archive contents.",
    art: <DecryptIllustration />,
    span: "md:col-span-3 lg:col-span-7",
    artClass: "h-[220px] sm:h-[240px]",
    accent: true,
    chips: ["Code", "Markdown", "Media", "PDF", "ZIP"],
    href: "/open",
    linkLabel: "Open viewer",
  },
];

const COMPARISON_ROWS = [
  ["Browser P2P files", "Yes", "Yes", "Apple devices", "No", "App required"],
  ["Windows + Android + iOS", "Yes", "Yes", "Apple only", "Upload / download", "Yes, app"],
  ["Encrypted async links", "AES-256-GCM", "No async vault", "No", "Server-managed", "Cloud chat"],
  ["Offline QR generation", "Yes", "Yes", "No", "No", "No"],
  ["Code + Markdown studio", "Built in", "Text pairing", "No", "No", "Messages only"],
  ["No sign-up", "Yes", "Yes", "Apple ID ecosystem", "Recipient optional", "Account required"],
] as const;

export function MarketingContent() {
  const reduced = useReducedMotion();
  const structural = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: structural,
    offset: ["start end", "end start"],
  });
  const spread = useTransform(scrollYProgress, [0, 0.5, 1], [64, 0, -32]);
  const inverted = useTransform(spread, (value) => -value);

  return (
    <>
      <TrustRouteExplorer />

      <section className="border-t border-hairline px-5 py-24 md:px-8">
        <div className="mx-auto max-w-6xl">
          <div className="mb-10 flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <h2 className="m-0 max-w-xl text-balance text-3xl font-medium tracking-[-.042em] md:text-4xl">
              Nothing leaves your device by default.
            </h2>
            <p className="mb-0 max-w-md text-pretty text-[13px] leading-6 text-secondary">
              Choose a live direct channel or an asynchronous encrypted vault. Each step shows what
              your browser does before bytes move.
            </p>
          </div>

          <motion.div
            initial={reduced ? undefined : "hidden"}
            whileInView={reduced ? undefined : "show"}
            viewport={{ once: true, margin: "-80px" }}
            variants={{ hidden: {}, show: { transition: { staggerChildren: 0.06 } } }}
            className="grid grid-cols-1 gap-3 md:grid-cols-6 lg:grid-cols-12"
          >
            {BENTO_CELLS.map((cell) => (
              <motion.div
                key={cell.title}
                className={cell.span}
                variants={{
                  hidden: { opacity: 0, y: 20, clipPath: "inset(6% 0 0 0)" },
                  show: {
                    opacity: 1,
                    y: 0,
                    clipPath: "inset(0% 0 0 0)",
                    transition: { duration: 0.6, ease: EASE_OUT_EXPO },
                  },
                }}
              >
                <SpotlightCard
                  className={`group flex h-full flex-col rounded-2xl p-2.5 transition-colors duration-200 hover:border-hairline-strong ${
                    cell.accent ? "border-hairline-strong/80" : ""
                  }`}
                >
                  <div
                    className={`surface-grid relative overflow-hidden rounded-xl border border-hairline bg-canvas ${cell.artClass}`}
                  >
                    {cell.accent && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 opacity-60"
                        style={{
                          background:
                            "radial-gradient(55% 60% at 50% 0%, rgba(16,185,129,0.09), transparent 72%)",
                        }}
                      />
                    )}
                    <span className="numeric absolute left-3 top-3 z-10 rounded-full border border-hairline bg-canvas/85 px-2.5 py-0.5 text-[9.5px] font-medium text-secondary backdrop-blur-sm">
                      {cell.badge}
                    </span>
                    <div className="relative h-full w-full">{cell.art}</div>
                  </div>

                  <div className="flex flex-1 flex-col justify-between px-3 pb-2.5 pt-4">
                    <div>
                      <div className="flex items-center justify-between gap-3">
                        <h3 className="m-0 text-[15px] font-semibold tracking-[-.025em] text-primary">
                          {cell.title}
                        </h3>
                        {cell.href && cell.linkLabel && (
                          <Link
                            href={cell.href}
                            className="inline-flex items-center gap-1 text-[11.5px] font-medium text-muted transition-colors duration-150 hover:text-[#10b981]"
                          >
                            {cell.linkLabel}
                            <ArrowUpRight
                              size={12}
                              className="transition-transform duration-150 ease-[var(--ease-out)] group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                            />
                          </Link>
                        )}
                      </div>
                      <p className="mb-0 mt-1.5 max-w-xl text-pretty text-[12.5px] leading-6 text-secondary">
                        {cell.copy}
                      </p>
                    </div>

                    {cell.chips && (
                      <div className="mt-4 flex flex-wrap gap-1.5 border-t border-hairline pt-3">
                        {cell.chips.map((chip) => (
                          <span
                            key={chip}
                            className="numeric rounded-md border border-hairline bg-canvas px-2 py-0.5 text-[10px] text-muted"
                          >
                            {chip}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </SpotlightCard>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      <LiveSealLab />

      <section ref={structural} className="overflow-hidden border-t border-hairline px-5 py-24 md:px-8">
        <div className="mx-auto max-w-6xl">
          <div className="grid items-center gap-14 md:grid-cols-2">
            <div>
              <h2 className="m-0 text-balance text-3xl font-medium leading-tight tracking-[-.042em]">
                One workspace. Two deliberately different paths.
              </h2>
              <p className="mt-4 max-w-md text-pretty text-[13.5px] leading-7 text-secondary">
                Nearby keeps the cloud out of the data plane. Global Link stores only the envelope
                required for asynchronous pickup. The same file queue, telemetry, and revoke
                controls span both.
              </p>
              <Link
                href="/security"
                className="group mt-6 inline-flex items-center gap-2 text-[13px] font-medium text-primary transition-opacity duration-150 hover:opacity-80"
              >
                Read the cryptographic boundary
                <ArrowRight
                  size={14}
                  className="transition-transform duration-150 ease-[var(--ease-out)] group-hover:translate-x-0.5"
                />
              </Link>
            </div>

            <BlueprintFrame>
              <div className="surface-grid relative h-[396px] overflow-hidden rounded-2xl border border-hairline bg-canvas/70">
                <motion.div
                  style={reduced ? undefined : { x: inverted }}
                  className="absolute left-[4%] top-6 w-[70%] rounded-2xl border border-emerald-500/35 bg-surface p-5 shadow-[0_24px_56px_-20px_rgba(0,0,0,.65)]"
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#34d399]">
                      <Radio size={12} />
                      Nearby · DTLS
                    </span>
                    <span className="numeric rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2 py-0.5 text-[9px] text-[#34d399]">
                      DIRECT
                    </span>
                  </div>
                  <div className="mt-7 flex items-center gap-2.5">
                    <div className="grid h-12 flex-1 place-items-center rounded-lg border border-hairline bg-canvas text-primary">
                      <Laptop size={18} strokeWidth={1.5} />
                    </div>
                    <div className="relative h-px w-10 bg-emerald-500/60">
                      <span className="absolute -top-[3px] left-1/2 h-[7px] w-[7px] -translate-x-1/2 rounded-full bg-[#10b981] shadow-[0_0_10px_#10b981]" />
                    </div>
                    <div className="grid h-12 flex-1 place-items-center rounded-lg border border-hairline bg-canvas text-primary">
                      <Smartphone size={18} strokeWidth={1.5} />
                    </div>
                  </div>
                  <p className="numeric mb-0 mt-5 text-[10px] text-muted">
                    64 KiB chunks · No object storage
                  </p>
                </motion.div>

                <motion.div
                  style={reduced ? undefined : { x: spread }}
                  className="absolute bottom-6 right-[4%] w-[72%] rounded-2xl border border-hairline-strong bg-elevated p-5 shadow-[0_24px_56px_-20px_rgba(0,0,0,.7)]"
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-primary">
                      <LockKeyhole size={12} className="text-[#06b6d4]" />
                      Global · AES-256-GCM
                    </span>
                    <span className="numeric rounded-full border border-hairline bg-canvas px-2 py-0.5 text-[9px] text-secondary">
                      BLKD v1
                    </span>
                  </div>
                  <div className="mt-6 flex gap-1.5 rounded-lg border border-hairline bg-canvas p-2 font-mono text-[8.5px]">
                    <span className="rounded border border-hairline bg-surface px-1.5 py-1 text-muted">
                      BLKD
                    </span>
                    <span className="rounded border border-hairline bg-surface px-1.5 py-1 text-muted">
                      12B IV
                    </span>
                    <span className="flex-1 truncate rounded border border-emerald-500/30 bg-emerald-500/10 px-2 py-1 text-center text-[#34d399]">
                      Ciphertext + 16B Tag
                    </span>
                  </div>
                  <div className="mt-4 flex items-center justify-between text-[10px] text-muted">
                    <span className="numeric inline-flex items-center gap-1 text-secondary">
                      <KeyRound size={11} className="text-[#06b6d4]" />
                      #k= stays in browser
                    </span>
                    <span className="numeric">50 MB max</span>
                  </div>
                </motion.div>
              </div>
            </BlueprintFrame>
          </div>
        </div>
      </section>

      <ComparisonTable />

      <section className="below-fold border-t border-hairline px-5 py-20 md:px-8">
        <div className="mx-auto max-w-6xl">
          <h2 className="m-0 text-3xl font-medium tracking-[-.042em]">
            From source to verified original.
          </h2>
          <ol className="mt-8 grid list-none gap-3 p-0 md:grid-cols-3">
            {howToSteps.map((step, index) => (
              <li
                key={step.name}
                className="rounded-2xl border border-hairline bg-surface p-5 transition-colors duration-150 hover:border-hairline-strong"
              >
                <span className="text-[11px] font-medium text-muted">Step {index + 1}</span>
                <h3 className="mb-0 mt-4 text-[15px] font-medium text-primary">{step.name}</h3>
                <p className="mb-0 mt-2 text-[12.5px] leading-6 text-secondary">{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="below-fold border-t border-hairline px-5 py-24 md:px-8">
        <div className="mx-auto grid max-w-5xl gap-12 md:grid-cols-[.7fr_1.3fr]">
          <div>
            <h2 className="m-0 text-3xl font-medium tracking-[-.042em]">Before you drop it.</h2>
            <p className="mt-3 text-[13px] leading-6 text-secondary">
              Specific answers about transport, cryptography, retention, and offline behavior.
            </p>
          </div>
          <FaqList />
        </div>
      </section>

      <section className="below-fold px-5 pb-8 pt-6 md:px-8">
        <div className="cta-glow mx-auto max-w-6xl overflow-hidden rounded-3xl border border-hairline px-6 py-16 text-center md:px-12 md:py-20">
          <h2 className="m-0 mx-auto max-w-xl text-balance text-3xl font-semibold tracking-[-.045em] text-primary md:text-5xl">
            Move your next file in a blink.
          </h2>
          <p className="mx-auto mb-0 mt-4 max-w-md text-pretty text-[14px] leading-7 text-secondary">
            Zero accounts, zero watermarks, zero plaintext cloud uploads. Start from your browser on
            any device.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <a
              href="#top"
              onClick={(event) => {
                event.preventDefault();
                window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
              }}
              className="btn-primary group h-11 px-5"
            >
              Drop a file
              <ArrowRight
                size={14}
                className="transition-transform duration-150 ease-[var(--ease-out)] group-hover:translate-x-0.5"
              />
            </a>
            <Link href="/nearby" className="btn-secondary h-11 px-5">
              <Radio size={14} className="text-[#10b981]" />
              Open Nearby P2P
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}

function ComparisonTable() {
  return (
    <section className="below-fold border-t border-hairline px-5 py-24 md:px-8">
      <div className="mx-auto max-w-6xl">
        <h2 className="m-0 text-3xl font-medium tracking-[-.042em]">
          Different tools, different trust models.
        </h2>
        <div className="mt-8 overflow-x-auto rounded-2xl border border-hairline bg-surface p-2">
          <table className="w-full min-w-[760px] border-collapse text-left text-[12px]">
            <thead>
              <tr className="border-b border-hairline text-muted">
                {["Capability", "BlinkDrop", "PairDrop", "AirDrop", "WeTransfer", "WhatsApp"].map(
                  (head, idx) => (
                    <th
                      key={head}
                      className={`p-4 font-medium ${idx === 1 ? "bg-elevated/60 text-primary" : ""}`}
                    >
                      {head}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {COMPARISON_ROWS.map((row) => (
                <tr
                  key={row[0]}
                  className="border-b border-hairline transition-colors duration-150 last:border-0 hover:bg-hover/40"
                >
                  {row.map((value, index) => (
                    <td
                      key={index}
                      className={`p-4 ${
                        index === 0
                          ? "text-primary"
                          : index === 1
                            ? "bg-elevated/40 font-medium text-primary"
                            : "text-muted"
                      }`}
                    >
                      {index === 1 && (
                        <Check
                          size={12}
                          className="mr-1.5 inline"
                          style={{ color: "var(--success)" }}
                        />
                      )}
                      {value}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-[11px] leading-5 text-muted">
          Capability summary, not a security certification. Product behavior and plan limits can
          change; verify each vendor&apos;s current documentation for your threat model.
        </p>
      </div>
    </section>
  );
}

function FaqList() {
  const [open, setOpen] = useState(0);

  return (
    <div className="border-t border-hairline">
      {homeFaqs.map(([question, answer], index) => (
        <div key={question} className="border-b border-hairline">
          <button
            type="button"
            onClick={() => setOpen(open === index ? -1 : index)}
            className="flex w-full items-center justify-between gap-4 py-5 text-left transition-colors duration-150 hover:text-primary"
            aria-expanded={open === index}
          >
            <span className="text-[13.5px] font-medium text-primary">{question}</span>
            <ChevronDown
              size={14}
              className={`shrink-0 text-muted transition-transform duration-200 ease-[var(--ease-out)] ${
                open === index ? "rotate-180" : ""
              }`}
            />
          </button>
          <div className="faq-grid" data-open={open === index}>
            <div>
              <p className="mb-5 mt-0 max-w-2xl text-pretty text-[12.5px] leading-6 text-secondary">
                {answer}
              </p>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
