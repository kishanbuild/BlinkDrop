"use client";
import { useRef, type ReactNode, type PointerEvent } from "react";

export function SpotlightCard({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const frame = useRef<number | null>(null);
  const move = (event: PointerEvent<HTMLDivElement>) => {
    if (frame.current !== null) return;
    const { clientX, clientY } = event;
    frame.current = requestAnimationFrame(() => {
      frame.current = null;
      const element = ref.current;
      if (!element) return;
      const rect = element.getBoundingClientRect();
      element.style.setProperty("--mx", `${clientX - rect.left}px`);
      element.style.setProperty("--my", `${clientY - rect.top}px`);
    });
  };
  return <div ref={ref} onPointerMove={move} className={`group relative overflow-hidden surface-card ${className}`}>
    <div className="pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 transition-opacity duration-200 ease-[var(--ease-out)] [@media(hover:hover)_and_(pointer:fine)]:group-hover:opacity-100" style={{ background: "radial-gradient(200px circle at var(--mx,50%) var(--my,50%), var(--hairline-strong), transparent 72%)", padding: 1, mask: "linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)", maskComposite: "exclude" }} />
    {children}
  </div>;
}
