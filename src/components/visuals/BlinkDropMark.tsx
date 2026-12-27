import { useId } from "react";

export function BlinkDropMark({ size = 28, className = "" }: { size?: number; className?: string }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={`group/mark shrink-0 ${className}`} aria-hidden="true">
      <defs><linearGradient id={id} x1="8" y1="5" x2="25" y2="28" gradientUnits="userSpaceOnUse"><stop stopColor="currentColor" stopOpacity=".95"/><stop offset="1" stopColor="currentColor" stopOpacity=".4"/></linearGradient></defs>
      <path d="M16 2.75 27.25 16 16 29.25 4.75 16 16 2.75Z" stroke="currentColor" strokeWidth="1.25" strokeLinejoin="round"/>
      <path d="m16 2.75-2.5 13.1L16 29.25l2.5-13.4L16 2.75Z" fill={`url(#${id})`} fillOpacity=".13" stroke="currentColor" strokeWidth=".9"/>
      <path d="M4.75 16h8.75m5 0h8.75M13.5 15.85h5" stroke="currentColor" strokeWidth="1.25"/>
      <path d="m8.2 10.1 5.3 5.75" stroke="currentColor" strokeOpacity=".25" strokeWidth=".8"/>
      <path className="opacity-0 transition-opacity duration-300 group-hover/mark:opacity-70" d="m7 11 7.5 8" stroke="currentColor" strokeWidth="1.6"/>
    </svg>
  );
}
