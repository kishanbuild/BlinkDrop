import { ImageResponse } from "next/og";
import { SITE_HOST } from "@/lib/site";

export const alt = "BlinkDrop — Share directly or drop encrypted";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          background: "#09090B",
          color: "#F4F4F5",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px",
          fontFamily: "sans-serif",
          position: "relative",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div
            style={{
              width: 52,
              height: 52,
              borderRadius: 14,
              background: "#18181B",
              border: "1px solid #27272A",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
              <path
                d="M16 2.6C16 2.6 5.6 13.6 5.6 19.9C5.6 25.7 10.25 30.3 16 30.3C21.75 30.3 26.4 25.7 26.4 19.9C26.4 13.6 16 2.6 16 2.6Z"
                fill="#F4F4F5"
              />
              <path
                d="M17.2 12.1L11.7 19.7H15.9L14.8 25.4L20.3 17.8H16.1L17.2 12.1Z"
                fill="#10B981"
              />
            </svg>
          </div>
          <div style={{ fontSize: 34, fontWeight: 600, letterSpacing: -1.4 }}>BlinkDrop</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", maxWidth: 960 }}>
          <div style={{ color: "#10B981", fontSize: 18, letterSpacing: 2.5, marginBottom: 22 }}>
            DIRECT P2P · AES-256-GCM · NO SIGN-UP
          </div>
          <div style={{ fontSize: 66, lineHeight: 1.05, letterSpacing: -3.5, fontWeight: 500 }}>
            Share directly or drop encrypted.
          </div>
          <div style={{ color: "#A1A1AA", fontSize: 24, marginTop: 24 }}>
            Files, folders, code and Markdown. Any OS.
          </div>
        </div>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            borderTop: "1px solid #27272A",
            paddingTop: 24,
            color: "#71717A",
            fontSize: 17,
          }}
        >
          <span>{SITE_HOST}</span>
          <span>BLKD v1 · WebRTC DTLS</span>
        </div>
      </div>
    ),
    size,
  );
}
