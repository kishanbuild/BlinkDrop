"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

export function OfflineState() {
  const [online, setOnline] = useState(false);

  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    const timer = window.setTimeout(update, 0);
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  return (
    <div className="max-w-md text-center">
      <svg
        width="140"
        height="110"
        viewBox="0 0 140 110"
        fill="none"
        className="mx-auto"
        aria-hidden="true"
      >
        <path
          d="M26 47a62 62 0 0 1 88 0M42 63a39 39 0 0 1 56 0M57 78a18 18 0 0 1 26 0"
          stroke={online ? "#10B981" : "var(--text-muted)"}
          strokeWidth="1.25"
          strokeLinecap="round"
          strokeDasharray={online ? "0" : "4 5"}
          style={{ transition: "stroke 200ms" }}
        />
        <circle cx="70" cy="91" r="4" fill={online ? "#10B981" : "var(--text-muted)"} />
        <path
          d="M18 17l104 82"
          stroke="var(--hairline-strong)"
          strokeWidth="1.25"
          opacity={online ? 0 : 1}
        />
      </svg>
      <p className="eyebrow mt-5" style={{ color: online ? "var(--success)" : undefined }}>
        {online ? "CONNECTION RESTORED" : "OFFLINE SHELL"}
      </p>
      <h1 className="mb-0 mt-3 text-3xl font-medium tracking-[-.04em]">
        {online ? "You’re back online." : "The network is out of range."}
      </h1>
      <p className="mt-3 text-pretty text-[12px] leading-6 text-secondary">
        {online
          ? "Nearby discovery and remote drops can reconnect now."
          : "Local .blinkdrop decryption still works. Remote downloads and cross-device signaling need connectivity; no transfer progress is simulated while offline."}
      </p>
      <div className="mt-6 flex justify-center gap-2">
        <Link href="/open" className="btn-primary">
          Decrypt a local drop
        </Link>
        {online && (
          <button onClick={() => location.reload()} className="btn-secondary">
            Reconnect
          </button>
        )}
      </div>
    </div>
  );
}
