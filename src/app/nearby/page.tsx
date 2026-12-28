import type { Metadata } from "next";
import { NearbyCanvas } from "@/features/p2p/NearbyCanvas";
import { SITE_NAME, absoluteUrl } from "@/lib/site";

const title = "Nearby P2P File Sharing";
const description =
  "Send files, folders, videos, GIFs and text directly between iPhone, Android, Windows, macOS and Linux with WebRTC. Pair on the same network or with a six-digit QR room.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/nearby" },
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    url: absoluteUrl("/nearby"),
    title: `${title} · ${SITE_NAME}`,
    description,
  },
  twitter: {
    card: "summary_large_image",
    title: `${title} · ${SITE_NAME}`,
    description,
  },
};

export default function NearbyPage() {
  return (
    <main className="px-4 py-10 md:px-8">
      <NearbyCanvas />
      <section className="mx-auto mt-20 grid max-w-[960px] gap-8 border-t border-hairline pt-12 md:grid-cols-3">
        <div>
          <p className="eyebrow">01 / DISCOVER</p>
          <h2 className="text-base font-medium">Salted network rooms</h2>
          <p className="text-[11px] leading-6 text-secondary">
            The server derives a room from a normalized IP plus a secret salt. Peers receive
            presence and signaling messages, never your raw IP from that endpoint.
          </p>
        </div>
        <div>
          <p className="eyebrow">02 / NEGOTIATE</p>
          <h2 className="text-base font-medium">ICE tells the truth</h2>
          <p className="text-[11px] leading-6 text-secondary">
            Public STUN assists direct connectivity. Optional TURN helps strict NATs. The interface
            reads the selected candidate pair before displaying LAN, STUN or TURN.
          </p>
        </div>
        <div>
          <p className="eyebrow">03 / DELIVER</p>
          <h2 className="text-base font-medium">Original bytes, not previews</h2>
          <p className="text-[11px] leading-6 text-secondary">
            Ordered 64 KiB chunks, bufferedAmount backpressure, file acknowledgements and OPFS
            writes keep transfers real. Smaller files fall back to Blob assembly.
          </p>
        </div>
      </section>
    </main>
  );
}
