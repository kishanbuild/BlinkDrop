"use client";
import Link from "next/link";
import { motion, useScroll, useTransform } from "motion/react";
import { ArrowRight, Check, ChevronDown } from "lucide-react";
import { useRef, useState } from "react";
import { BlueprintFrame } from "@/components/visuals/BlueprintFrame";
import { SpotlightCard } from "@/components/visuals/SpotlightCard";
import { DecryptIllustration, LinkQrIllustration, P2pBridgeIllustration, SealIllustration } from "@/components/visuals/BentoIllustrations";
import { EASE_OUT_EXPO } from "@/lib/motion";
import { howToSteps } from "@/data/how-to";
import { homeFaqs } from "@/data/faqs";

const cells = [
  { number: "01", title: "Nearby P2P", copy: "WebRTC DataChannels move the actual bytes device to device. Public STUN aids discovery; optional TURN is identified when relayed.", art: <P2pBridgeIllustration/> },
  { number: "02", title: "Seal locally", copy: "Filenames, MIME types and payload bytes enter one authenticated BLKD envelope before an upload begins.", art: <SealIllustration/> },
  { number: "03", title: "Link, code & QR", copy: "Short links cross devices. The AES key stays after #k=, and QR generation happens offline in your browser.", art: <LinkQrIllustration/> },
  { number: "04", title: "Decrypt & verify", copy: "AES-GCM verifies the authentication tag before BlinkDrop renders text, media, Markdown or archive contents.", art: <DecryptIllustration/> },
];


export function MarketingContent() {
  const structural = useRef<HTMLElement>(null); const { scrollYProgress } = useScroll({ target: structural, offset: ["start end", "end start"] });
  const spread = useTransform(scrollYProgress, [0,.5,1], [70,0,-40]); const inverted = useTransform(spread, (value) => -value);
  return <>
    <section className="border-t border-hairline px-5 py-24 md:px-8"><div className="mx-auto max-w-6xl"><div className="mb-10 flex flex-col justify-between gap-4 md:flex-row md:items-end"><div><p className="eyebrow">TWO DATA PLANES / ONE WORKSPACE</p><h2 className="mb-0 mt-3 max-w-xl text-balance text-3xl font-medium tracking-[-.045em] md:text-4xl">Nothing leaves your device by default.</h2></div><p className="max-w-md text-pretty text-[12px] leading-6 text-secondary">Choose a live direct channel or an asynchronous encrypted vault. Each mode makes its trust boundary visible.</p></div>
      <motion.div initial="hidden" whileInView="show" viewport={{ once: true, margin: "-80px" }} variants={{ hidden: {}, show: { transition: { staggerChildren: .09 } } }} className="grid gap-3 md:grid-cols-2">{cells.map((cell) => <motion.div key={cell.number} variants={{ hidden: { opacity: 0, y: 28, clipPath: "inset(8% 0 0 0)" }, show: { opacity: 1, y: 0, clipPath: "inset(0% 0 0 0)", transition: { duration: .7, ease: EASE_OUT_EXPO } } }}><SpotlightCard className="h-full rounded-2xl p-2"><div className="aspect-[16/10] overflow-hidden rounded-xl border border-hairline bg-canvas">{cell.art}</div><div className="p-4 pb-3"><p className="eyebrow">{cell.number} / {cell.title}</p><p className="mb-0 mt-2 max-w-lg text-pretty text-[12px] leading-6 text-secondary">{cell.copy}</p></div></SpotlightCard></motion.div>)}</motion.div>
    </div></section>
    <section ref={structural} className="overflow-hidden border-t border-hairline px-5 py-24 md:px-8"><div className="mx-auto max-w-6xl"><div className="grid items-center gap-14 md:grid-cols-2"><div><p className="eyebrow">TRUST IS A ROUTING DECISION</p><h2 className="mb-0 mt-3 text-balance text-3xl font-medium leading-tight tracking-[-.045em]">One input. Two deliberately different paths.</h2><p className="mt-5 max-w-md text-pretty text-[13px] leading-7 text-secondary">Nearby keeps the cloud out of the data plane. Global Link stores only the envelope required for asynchronous pickup. The same file queue, telemetry and history controls span both.</p><Link href="/security" className="mt-6 inline-flex items-center gap-2 text-[12px] font-medium">Read the cryptographic boundary <ArrowRight size={13}/></Link></div>
      <BlueprintFrame><div className="relative h-[360px]"><motion.div style={{ x: inverted }} className="absolute left-[8%] top-10 w-[62%] rounded-2xl border border-hairline bg-surface p-5 shadow-[var(--specular)]"><p className="eyebrow" style={{ color: "var(--success)" }}>NEARBY / DTLS</p><div className="mt-10 flex items-center gap-3"><span className="h-12 flex-1 rounded-lg border border-hairline bg-canvas"/><span className="h-px w-12 bg-primary"/><span className="h-12 flex-1 rounded-lg border border-hairline bg-canvas"/></div><p className="numeric mt-5 text-[10px] text-muted">DEVICE ↔ DEVICE · NO OBJECT STORAGE</p></motion.div><motion.div style={{ x: spread }} className="absolute bottom-8 right-[6%] w-[65%] rounded-2xl border border-hairline-strong bg-elevated p-5 shadow-[var(--specular)]"><p className="eyebrow">GLOBAL / AES-256-GCM</p><div className="mt-8 space-y-2">{[70,90,55].map((width) => <div key={width} className="h-3 rounded-sm bg-hover" style={{ width: `${width}%` }}/>)}</div><p className="numeric mt-6 text-[10px] text-muted">BLKD → OPAQUE OBJECT → #k= KEY</p></motion.div></div></BlueprintFrame>
    </div></div></section>
    <Comparison/>
    <section className="border-t border-hairline px-5 py-20 md:px-8"><div className="mx-auto max-w-6xl"><p className="eyebrow">HOW TO / THREE DELIBERATE STEPS</p><h2 className="mb-0 mt-3 text-3xl font-medium tracking-[-.045em]">From source to verified original.</h2><ol className="mt-8 grid gap-3 p-0 md:grid-cols-3">{howToSteps.map((step,index)=><li key={step.name} className="rounded-2xl border border-hairline bg-surface p-5"><span className="numeric text-[10px] text-muted">0{index+1}</span><h3 className="mb-0 mt-5 text-base font-medium">{step.name}</h3><p className="mb-0 mt-2 text-[11px] leading-6 text-secondary">{step.text}</p></li>)}</ol></div></section>
    <section className="border-t border-hairline px-5 py-24 md:px-8"><div className="mx-auto grid max-w-5xl gap-12 md:grid-cols-[.7fr_1.3fr]"><div><p className="eyebrow">PLAIN ANSWERS</p><h2 className="mb-0 mt-3 text-3xl font-medium tracking-[-.045em]">Before you drop it.</h2><p className="mt-4 text-[12px] leading-6 text-secondary">Specific answers about transport, cryptography, retention and offline behavior.</p></div><FaqList/></div></section>
  </>;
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
  return <section className="border-t border-hairline px-5 py-24 md:px-8"><div className="mx-auto max-w-6xl"><p className="eyebrow">FACTUAL CAPABILITY MAP</p><h2 className="mb-0 mt-3 text-3xl font-medium tracking-[-.045em]">Different tools, different trust models.</h2><div className="mt-8 overflow-x-auto rounded-2xl border border-hairline bg-surface p-2"><table className="w-full min-w-[760px] border-collapse text-left text-[11px]"><thead><tr className="border-b border-hairline text-muted">{["Capability","BlinkDrop","PairDrop","AirDrop","WeTransfer","WhatsApp"].map((head,idx) => <th key={head} className={`p-4 font-medium ${idx === 1 ? "bg-elevated/60 text-primary first:rounded-tl-lg" : ""}`}>{head}</th>)}</tr></thead><tbody>{rows.map((row) => <tr key={row[0]} className="border-b border-hairline transition-colors duration-150 last:border-0 hover:bg-hover/40">{row.map((value,index) => <td key={index} className={`p-4 ${index === 0 ? "text-primary" : index === 1 ? "bg-elevated/40 font-medium text-primary" : "text-muted"}`}>{index === 1 && <Check size={11} className="mr-1.5 inline" style={{ color: "var(--success)" }}/>} {value}</td>)}</tr>)}</tbody></table></div><p className="mt-3 text-[10px] leading-5 text-muted">Capability summary, not a security certification. Product behavior and plan limits can change; verify each vendor’s current documentation for your threat model.</p></div></section>;
}
function FaqList() {
  const [open, setOpen] = useState(0);
  return <div className="border-t border-hairline">{homeFaqs.map(([question,answer],index) => <div key={question} className="border-b border-hairline"><button onClick={() => setOpen(open === index ? -1 : index)} className="flex w-full items-center justify-between gap-4 py-5 text-left transition-colors duration-150 hover:text-primary" aria-expanded={open === index}><span className="text-[13px] font-medium text-primary">{question}</span><ChevronDown size={14} className={`shrink-0 text-muted transition-transform duration-200 ease-[var(--ease-out)] ${open === index ? "rotate-180" : ""}`}/></button><div className="faq-grid" data-open={open === index}><div><p className="mb-5 mt-0 max-w-2xl text-pretty text-[12px] leading-6 text-secondary">{answer}</p></div></div></div>)}</div>;
}
