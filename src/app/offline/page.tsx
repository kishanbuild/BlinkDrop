import type { Metadata } from "next";
import { OfflineState } from "@/components/OfflineState";
export const metadata: Metadata = { title: "Offline", robots: { index: false } };
export default function OfflinePage() { return <main className="grid min-h-[70dvh] place-items-center px-5"><OfflineState/></main>; }
