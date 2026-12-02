"use client";

import React, { useEffect, useState } from "react";
import QRCode from "qrcode";
import { IconDownload } from "@tabler/icons-react";

interface QrCodeCardProps {
  value: string;
}

/**
 * Generates QR codes locally in the browser using SVG data (no external third-party URL leakage).
 */
export function QrCodeCard({ value }: QrCodeCardProps) {
  const [svgMarkup, setSvgMarkup] = useState<string>("");
  const [pngUrl, setPngUrl] = useState<string>("");

  useEffect(() => {
    let active = true;
    if (!value) {
      setSvgMarkup("");
      setPngUrl("");
      return;
    }

    void (async () => {
      try {
        const [svg, png] = await Promise.all([
          QRCode.toString(value, {
            type: "svg",
            margin: 2,
            width: 200,
            color: { dark: "#FFFFFF", light: "#090D16" },
          }),
          QRCode.toDataURL(value, {
            margin: 2,
            width: 400,
            color: { dark: "#FFFFFF", light: "#090D16" },
          }),
        ]);
        if (active) {
          setSvgMarkup(svg);
          setPngUrl(png);
        }
      } catch {
        if (active) {
          setSvgMarkup("");
          setPngUrl("");
        }
      }
    })();

    return () => {
      active = false;
    };
  }, [value]);

  if (!svgMarkup) {
    return (
      <div className="flex h-48 w-48 items-center justify-center rounded-2xl border border-blue-400/40 bg-neutral-950 text-xs text-neutral-400">
        Generating QR...
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-2">
      <div
        className="w-48 h-48 rounded-2xl p-2 border-2 border-blue-400/70 bg-[#090D16] shadow-lg overflow-hidden [&_svg]:w-full [&_svg]:h-full"
        aria-label="Share link QR code"
        dangerouslySetInnerHTML={{ __html: svgMarkup }}
      />
      {pngUrl && (
        <a
          href={pngUrl}
          download="blinkdrop-qr.png"
          className="inline-flex items-center gap-1.5 text-xs text-blue-300 hover:text-blue-200 transition-colors"
        >
          <IconDownload className="w-3.5 h-3.5" />
          Download QR PNG
        </a>
      )}
    </div>
  );
}
