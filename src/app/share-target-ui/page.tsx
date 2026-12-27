import type { Metadata } from "next";
import { Suspense } from "react";
import { ShareTargetIntake } from "@/features/studio/ShareTargetIntake";
export const metadata: Metadata = { title: "Shared to BlinkDrop", robots: { index: false, follow: false } };
export default function ShareTargetPage() { return <main className="px-4 py-12 md:px-8"><Suspense fallback={<div className="mx-auto h-72 max-w-xl animate-pulse rounded-2xl bg-surface"/>}><ShareTargetIntake/></Suspense></main>; }
