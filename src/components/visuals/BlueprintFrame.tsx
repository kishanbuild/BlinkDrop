import type { ReactNode } from "react";

export function Crosshair({ className = "" }: { className?: string }) {
  return <svg className={`pointer-events-none absolute h-[9px] w-[9px] text-muted ${className}`} viewBox="0 0 9 9" fill="none" aria-hidden="true"><path d="M4.5 0v9M0 4.5h9" stroke="currentColor" strokeWidth="1"/></svg>;
}

export function BlueprintFrame({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`relative ${className}`}><Crosshair className="-left-[5px] -top-[5px]"/><Crosshair className="-right-[5px] -top-[5px]"/><Crosshair className="-bottom-[5px] -left-[5px]"/><Crosshair className="-bottom-[5px] -right-[5px]"/>{children}</div>;
}
