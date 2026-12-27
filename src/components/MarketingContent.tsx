"use client";
import Link from "next/link";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { ArrowRight, Check, ChevronDown } from "lucide-react";
import { useRef, useState } from "react";
import { BlueprintFrame } from "@/components/visuals/BlueprintFrame";
import { SpotlightCard } from "@/components/visuals/SpotlightCard";
import {
  DecryptIllustration,
  LinkQrIllustration,
  P2pBridgeIllustration,
  SealIllustration,
} from "@/components/visuals/BentoIllustrations";
import { TrustRouteExplorer } from "@/components/TrustRouteExplorer";
import { LiveSealLab } from "@/components/LiveSealLab";
import { EASE_OUT_EXPO } from "@/lib/motion";
import { howToSteps } from "@/data/how-to";
import { homeFaqs } from "@/data/faqs";

const cells = [
  {
    title: "Nearby P2P",
    copy: "WebRTC DataChannels move the actual bytes device to device. Public STUN aids discovery; optional TURN is labeled honestly when relayed.",
    art: <P2pBridgeIllustration />,
  },
  {
    title: "Seal locally",
    copy: "Filenames, MIME types, and payload bytes enter one authenticated BLKD envelope before any upload begins.",
    art: <SealIllustration />,
  },
  {
    title: "Link, code & QR",
    copy: "Short links cross devices. The AES key stays after #k=, and QR generation runs locally in your browser.",
    art: <LinkQrIllustration />,
  },
  {
    title: "Decrypt & verify",
    copy: "AES-GCM verifies the authentication tag before BlinkDrop renders text, media, Markdown, or archive contents.",
    art: <DecryptIllustration />,
  },
];

export function MarketingContent() {
  const reduced = useReducedMotion();
  const structural = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: structural, offset: ["start end", "end start"] });
  const spread = useTransform(scrollYProgress, [0, 0.5, 1], [64, 0, -32]);
  const inverted = useTransform(spread, (value) => -value);

  return (
    <>
      <TrustRouteExplorer />

      <section className="border-t border-hairline px-5 py-24 md:px-8">
        <div className="mx-auto max-w-6xl">
          <div className="mb-10 flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <h2 className="m-0 max-w-xl text-balance text-3xl font-medium tracking-[-.042em] md:text-4xl">
                Nothing leaves your device by default.
              </h2>
            </div>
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
            className="grid gap-3 md:grid-cols-2"
          >
            {cells.map((cell) => (
              <motion.div
                key={cell.title}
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
                <SpotlightCard className="h-full rounded-2xl p-2">
                  <div className="aspect-[16/10] overflow-hidden rounded-xl border border-hairline bg-canvas">
                    {cell.art}
                  </div>
                  <div className="p-4 pb-3">
                    <h3 className="m-0 text-[14px] font-medium tracking-[-.02em] text-primary">
                      {cell.title}
                    </h3>
                    <p className="mb-0 mt-1.5 max-w-lg text-pretty text-[12.5px] leading-6 text-secondary">
                      {cell.copy}
                    </p>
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
              <div className="relative h-[340px]">
                <motion.div
                  style={reduced ? undefined : { x: inverted }}
                  className="absolute left-[6%] top-9 w-[64%] rounded-2xl border border-hairline bg-surface p-5 shadow-[var(--specular)]"
                >
                  <p className="m-0 text-[11px] font-medium" style={{ color: "var(--success)" }}>
                    Nearby · DTLS
                  </p>
                  <div className="mt-9 flex items-center gap-3">
                    <span className="h-12 flex-1 rounded-lg border border-hairline bg-canvas" />
                    <span className="h-px w-10 bg-primary" />
                    <span className="h-12 flex-1 rounded-lg border border-hairline bg-canvas" />
                  </div>
                  <p className="numeric mb-0 mt-5 text-[10px] text-muted">
                    Device ↔ Device · No object storage
                  </p>
                </motion.div>
                <motion.div
                  style={reduced ? undefined : { x: spread }}
                  className="absolute bottom-8 right-[5%] w-[66%] rounded-2xl border border-hairline-strong bg-elevated p-5 shadow-[var(--specular)]"
                >
                  <p className="m-0 text-[11px] font-medium text-primary">Global · AES-256-GCM</p>
                  <div className="mt-7 space-y-2">
                    {[70, 90, 55].map((width) => (
                      <div key={width} className="h-3 rounded-sm bg-hover" style={{ width: `${width}%` }} />
                    ))}
                  </div>
                  <p className="numeric mb-0 mt-6 text-[10px] text-muted">
                    BLKD → Opaque object → #k= key
                  </p>
                </motion.div>
              </div>
            </BlueprintFrame>
          </div>
        </div>
      </section>

      <Comparison />

      <section className="border-t border-hairline px-5 py-20 md:px-8">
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

      <section className="border-t border-hairline px-5 py-24 md:px-8">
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
    </>
  );
}

function Comparison() {
  const rows = [
    ["Browser P2P files", "Yes", "Yes", "Apple devices", "No", "App required"],
    ["Windows + Android + iOS", "Yes", "Yes", "Apple only", "Upload / download", "Yes, app"],
    ["Encrypted async links", "AES-256-GCM", "No async vault", "No", "Server-managed", "Cloud chat"],
    ["Offline QR generation", "Yes", "Yes", "No", "No", "No"],
    ["Code + Markdown studio", "Built in", "Text pairing", "No", "No", "Messages only"],
    ["No sign-up", "Yes", "Yes", "Apple ID ecosystem", "Recipient optional", "Account required"],
  ];

  return (
    <section className="border-t border-hairline px-5 py-24 md:px-8">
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
              {rows.map((row) => (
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
                        <Check size={12} className="mr-1.5 inline" style={{ color: "var(--success)" }} />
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
