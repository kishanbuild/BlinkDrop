"use client";
import { useEffect, useState } from "react";
import { Download } from "lucide-react";

export function QrFrame({ value, size = 190, showDownload = true }: { value: string; size?: number; showDownload?: boolean }) {
  const [svg, setSvg] = useState("");
  useEffect(() => {
    let live = true;
    void import("qrcode").then((QRCode) => QRCode.toString(value, { type: "svg", errorCorrectionLevel: "Q", margin: 1, color: { dark: "#09090B", light: "#FFFFFF" } })).then((result) => { if (live) setSvg(result); }).catch(() => { if (live) setSvg(""); });
    return () => { live = false; };
  }, [value]);
  const download = async () => {
    const QRCode = await import("qrcode");
    const data = await QRCode.toDataURL(value, { errorCorrectionLevel: "Q", margin: 2, width: 1024, color: { dark: "#09090B", light: "#FFFFFF" } });
    const anchor = document.createElement("a"); anchor.href = data; anchor.download = "blinkdrop-qr.png"; anchor.click();
  };
  return <div className="inline-flex flex-col items-center gap-3">
    <div className="group relative rounded-xl border border-hairline bg-white p-3" style={{ width: size + 26 }} aria-label="QR code for this BlinkDrop link">
      {["left-1 top-1 border-l border-t","right-1 top-1 border-r border-t","bottom-1 left-1 border-b border-l","bottom-1 right-1 border-b border-r"].map((position) => <span key={position} className={`pointer-events-none absolute h-3 w-3 border-zinc-500 ${position}`}/>) }
      <div className="relative overflow-hidden" style={{ width: size, height: size }}>
        {svg ? <div className="[&>svg]:block [&>svg]:h-full [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: svg }}/> : <div className="h-full w-full animate-pulse bg-zinc-100"/>}
        <span className="scan-line pointer-events-none absolute inset-x-0 top-0 h-px bg-zinc-500/30 opacity-0 group-hover:opacity-100"/>
      </div>
    </div>
    {showDownload && <button onClick={() => void download()} className="btn-secondary min-h-8 px-3 text-[11px]"><Download size={13} strokeWidth={1.5}/>Download QR PNG</button>}
  </div>;
}
