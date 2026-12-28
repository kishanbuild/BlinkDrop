import type { Metadata } from "next";
import { Suspense } from "react";
import { DecryptViewer } from "@/features/vault/DecryptViewer";

export const metadata: Metadata = {
  title: "Decrypt a BlinkDrop",
  description:
    "Decrypt and verify BLKD files locally with AES-256-GCM. Open encrypted links or drop local .blinkdrop files offline.",
  robots: { index: false, follow: false },
  alternates: { canonical: "/open" },
};

export default function OpenPage() {
  return (
    <main className="px-4 py-12 md:px-8">
      <Suspense
        fallback={<div className="mx-auto h-96 max-w-[760px] animate-pulse rounded-2xl bg-surface" />}
      >
        <DecryptViewer />
      </Suspense>
    </main>
  );
}
