"use client";
import Link from "next/link";
import { ArrowUpRight, Braces, Check, Code2, LockKeyhole, Radio, ShieldCheck } from "lucide-react";
import { SpotlightCard } from "@/components/visuals/SpotlightCard";

function MiniRadar() {
  return (
    <div className="relative flex h-[112px] items-center justify-center overflow-hidden rounded-lg border border-hairline bg-canvas surface-grid">
      <div className="relative h-24 w-24 rounded-full border border-hairline-strong/60">
        <div className="absolute inset-3 rounded-full border border-hairline" />
        <div className="absolute inset-6 rounded-full border border-hairline" />
        <div className="radar-sweep absolute inset-0 rounded-full opacity-70 transition-opacity duration-200 group-hover:opacity-100" />
        <span className="absolute left-1/2 top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary shadow-[0_0_12px_rgba(16,185,129,.7)]" />
        <span className="absolute right-[18%] top-[24%] h-2 w-2 rounded-full bg-[#10b981] shadow-[0_0_10px_rgba(16,185,129,.9)] transition-transform duration-300 ease-[var(--ease-out)] group-hover:scale-125" />
        <span className="absolute bottom-[22%] left-[20%] h-1.5 w-1.5 rounded-full bg-[#06b6d4] shadow-[0_0_8px_rgba(6,182,212,.8)] transition-transform duration-300 ease-[var(--ease-out)] group-hover:scale-125" />
      </div>
      <span className="numeric absolute bottom-2 right-2.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[9px] text-[#34d399]">
        DTLS
      </span>
    </div>
  );
}

function MiniCode() {
  return (
    <div className="relative flex h-[112px] flex-col justify-between overflow-hidden rounded-lg border border-hairline bg-canvas p-3 font-mono text-[9.5px] leading-[1.6]">
      <div className="flex items-center justify-between border-b border-hairline pb-1.5">
        <span className="text-muted">crypto.ts</span>
        <span className="flex gap-1">
          <span className="h-1.5 w-1.5 rounded-full bg-hairline-strong" />
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500/70" />
        </span>
      </div>
      <div className="space-y-0.5 transition-transform duration-300 ease-[var(--ease-out)] group-hover:translate-x-0.5">
        <div>
          <span className="text-[#06b6d4]">const</span>{" "}
          <span className="text-primary">key</span>{" "}
          <span className="text-muted">=</span>{" "}
          <span className="text-[#34d399]">randomBytes(32)</span>
        </div>
        <div>
          <span className="text-[#06b6d4]">const</span>{" "}
          <span className="text-primary">sealed</span>{" "}
          <span className="text-muted">=</span>{" "}
          <span className="text-secondary">aesGcm(bytes)</span>
        </div>
        <div className="flex items-center">
          <span className="text-muted">return</span>{" "}
          <span className="ml-1 text-[#34d399]">`#k=$&#123;key&#125;`</span>
          <span className="caret-blink ml-0.5 inline-block h-3 w-[1.5px] bg-[#10b981]" />
        </div>
      </div>
    </div>
  );
}

function MiniMarkdown() {
  return (
    <div className="relative grid h-[112px] grid-cols-2 gap-1.5 overflow-hidden rounded-lg border border-hairline bg-canvas p-2.5">
      <div className="flex flex-col gap-1.5 rounded-md border border-hairline bg-surface p-2 font-mono text-[8.5px] text-muted">
        <span className="text-primary">## Release</span>
        <span>- [x] P2P live</span>
        <span>- [x] BLKD v1</span>
        <span className="mt-auto text-[7.5px] opacity-70">GFM · draft</span>
      </div>
      <div className="flex flex-col gap-1.5 rounded-md border border-emerald-500/20 bg-surface p-2 transition-colors duration-200 group-hover:border-emerald-500/40">
        <span className="text-[10px] font-semibold tracking-tight text-primary">Release</span>
        <span className="flex items-center gap-1 text-[8.5px] text-secondary">
          <Check size={9} style={{ color: "var(--success)" }} />
          P2P live
        </span>
        <span className="flex items-center gap-1 text-[8.5px] text-secondary">
          <Check size={9} style={{ color: "var(--success)" }} />
          BLKD v1
        </span>
        <span className="mt-auto h-1 w-10 rounded-full bg-emerald-500/35" />
      </div>
    </div>
  );
}

function MiniDecrypt() {
  return (
    <div className="relative flex h-[112px] flex-col items-center justify-center gap-2 overflow-hidden rounded-lg border border-hairline bg-canvas surface-grid">
      <div className="relative grid h-12 w-12 place-items-center rounded-full border border-emerald-500/35 bg-emerald-500/10 text-[#10b981] shadow-[0_0_24px_-4px_rgba(16,185,129,.45)] transition-transform duration-300 ease-[var(--ease-out)] group-hover:scale-110">
        <LockKeyhole size={18} strokeWidth={1.6} />
      </div>
      <span className="numeric rounded-full border border-hairline bg-surface px-2.5 py-0.5 text-[9px] text-secondary transition-colors duration-200 group-hover:border-emerald-500/40 group-hover:text-primary">
        GCM tag · Verified
      </span>
    </div>
  );
}

const workspaces = [
  {
    href: "/nearby",
    title: "Nearby P2P",
    desc: "Direct WebRTC radar & QR pairing",
    icon: Radio,
    scene: <MiniRadar />,
  },
  {
    href: "/code-snippets",
    title: "Code Studio",
    desc: "CodeMirror 6 · 12 code languages",
    icon: Code2,
    scene: <MiniCode />,
  },
  {
    href: "/txt-share",
    title: "Markdown Studio",
    desc: "Split GFM notes & live preview",
    icon: Braces,
    scene: <MiniMarkdown />,
  },
  {
    href: "/open",
    title: "Decrypt Viewer",
    desc: "Open links or .blinkdrop offline",
    icon: ShieldCheck,
    scene: <MiniDecrypt />,
  },
];

export function WorkspaceBento() {
  return (
    <nav aria-label="BlinkDrop workspaces" className="mt-12 lg:mt-16">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {workspaces.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="group block rounded-2xl outline-none transition-transform duration-200 ease-[var(--ease-out)] active:scale-[0.985] focus-visible:ring-2 focus-visible:ring-primary"
          >
            <SpotlightCard className="h-full rounded-2xl p-2.5 transition-colors duration-200 group-hover:border-hairline-strong">
              {item.scene}
              <div className="flex items-start justify-between gap-2 px-1.5 pb-1 pt-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-[12.5px] font-medium text-primary">
                    <item.icon
                      size={13}
                      strokeWidth={1.6}
                      className="text-muted transition-colors duration-150 group-hover:text-[#10b981]"
                    />
                    <span>{item.title}</span>
                  </div>
                  <p className="mb-0 mt-1 text-[11px] leading-5 text-muted">{item.desc}</p>
                </div>
                <ArrowUpRight
                  size={13}
                  className="mt-0.5 shrink-0 text-muted transition-[transform,color] duration-200 ease-[var(--ease-out)] group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary"
                />
              </div>
            </SpotlightCard>
          </Link>
        ))}
      </div>
    </nav>
  );
}
