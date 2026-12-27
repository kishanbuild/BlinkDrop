"use client";
import { Laptop, Smartphone, Tablet, Monitor, Radio } from "lucide-react";
import type { ReactNode } from "react";

export function RadarStage({ children, active = false, scanning = true }: { children?: ReactNode; active?: boolean; scanning?: boolean }) {
  return <div className={`relative mx-auto aspect-square w-full max-w-[570px] ${active ? "scale-[1.015]" : ""} transition-transform duration-500`} aria-label="Nearby device discovery radar">
    <svg className="absolute inset-0 h-full w-full text-hairline-strong" viewBox="0 0 600 600" fill="none" aria-hidden="true">
      {[82,146,210,272].map((radius, index) => <circle key={radius} cx="300" cy="300" r={radius} stroke="currentColor" strokeWidth="1" strokeDasharray={index % 2 ? "2 7" : undefined}/>) }
      <circle cx="300" cy="300" r="40" stroke="currentColor" strokeWidth="1"/>
      <path d="M300 18v564M18 300h564M101 101l398 398M499 101 101 499" stroke="currentColor" strokeOpacity=".35" strokeWidth=".8"/>
      {Array.from({ length: 48 }, (_, index) => <line key={index} x1="300" y1="20" x2="300" y2={index % 4 === 0 ? "30" : "25"} stroke="currentColor" strokeWidth="1" transform={`rotate(${index * 7.5} 300 300)`}/>) }
      {scanning && <><circle className="radar-pulse" cx="300" cy="300" r="205" stroke="currentColor" strokeWidth="1.2"/><circle className="radar-pulse [animation-delay:1.4s]" cx="300" cy="300" r="205" stroke="currentColor" strokeWidth="1.2"/></>}
      <path d="M300 300 478 122A252 252 0 0 1 548 271Z" fill="currentColor" fillOpacity=".025"/>
    </svg>
    <div className="absolute inset-0">{children}</div>
  </div>;
}

export function DeviceGlyph({ kind = "laptop", size = 20 }: { kind?: string; size?: number }) {
  const props = { size, strokeWidth: 1.5, "aria-hidden": true } as const;
  if (kind === "phone") return <Smartphone {...props}/>;
  if (kind === "tablet") return <Tablet {...props}/>;
  if (kind === "desktop") return <Monitor {...props}/>;
  if (kind === "radio") return <Radio {...props}/>;
  return <Laptop {...props}/>;
}

export function RadialProgressRing({ progress, size = 64 }: { progress: number; size?: number }) {
  const radius = 27; const circumference = Math.PI * 2 * radius;
  return <svg width={size} height={size} viewBox="0 0 64 64" className="absolute -inset-1 -rotate-90 overflow-visible" aria-hidden="true"><circle cx="32" cy="32" r={radius} fill="none" stroke="var(--hairline)" strokeWidth="1.5"/><circle cx="32" cy="32" r={radius} fill="none" stroke="var(--success)" strokeWidth="1.8" strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={circumference * (1 - Math.max(0, Math.min(1, progress)))} style={{ transition: "stroke-dashoffset 180ms linear" }}/></svg>;
}
