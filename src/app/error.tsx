"use client";

import Link from "next/link";
import { RotateCcw } from "lucide-react";
import { BlinkDropMark } from "@/components/visuals/BlinkDropMark";

export default function ErrorBoundary({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="grid min-h-[70dvh] place-items-center px-5 py-20">
      <div className="max-w-md text-center">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl border border-hairline-strong bg-surface shadow-[var(--specular)]">
          <BlinkDropMark className="h-7 w-7" />
        </div>
        <p className="eyebrow mt-6" style={{ color: "var(--danger)" }}>
          UNEXPECTED ERROR
        </p>
        <h1 className="mb-0 mt-3 text-balance text-3xl font-medium tracking-[-.042em] text-primary md:text-4xl">
          Something interrupted this view.
        </h1>
        <p className="mt-3 text-pretty text-[13px] leading-6 text-secondary">
          No unencrypted payload was uploaded. Retry this screen or return home to start a fresh
          transfer.
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-2.5">
          <button type="button" onClick={() => reset()} className="btn-primary">
            <RotateCcw size={14} strokeWidth={1.7} />
            Try again
          </button>
          <Link href="/" className="btn-secondary">
            Return home
          </Link>
        </div>
      </div>
    </main>
  );
}
