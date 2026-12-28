import Link from "next/link";
import { ArrowLeft, Radio } from "lucide-react";
import { BlinkDropMark } from "@/components/visuals/BlinkDropMark";

export default function NotFound() {
  return (
    <main className="grid min-h-[70dvh] place-items-center px-5 py-20">
      <div className="max-w-md text-center">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl border border-hairline-strong bg-surface shadow-[var(--specular)]">
          <BlinkDropMark className="h-7 w-7" />
        </div>
        <p className="eyebrow numeric mt-6">404 / LINK NOT FOUND</p>
        <h1 className="mb-0 mt-3 text-balance text-3xl font-medium tracking-[-.042em] text-primary md:text-4xl">
          This drop has vanished.
        </h1>
        <p className="mt-3 text-pretty text-[13px] leading-6 text-secondary">
          The page or short link may have expired, been burned after viewing, been revoked by its
          creator, or never existed.
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-2.5">
          <Link href="/" className="btn-primary">
            <ArrowLeft size={14} strokeWidth={1.7} />
            Back to BlinkDrop
          </Link>
          <Link href="/nearby" className="btn-secondary">
            <Radio size={14} strokeWidth={1.7} className="text-[#10b981]" />
            Nearby P2P
          </Link>
        </div>
      </div>
    </main>
  );
}
