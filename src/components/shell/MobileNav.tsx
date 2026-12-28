"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { Code2, FilePlus2, Radio, ShieldCheck } from "lucide-react";

const MOBILE_ITEMS = [
  { href: "/nearby", label: "Nearby", icon: Radio },
  { href: "/", label: "Drop", icon: FilePlus2 },
  { href: "/code-snippets", label: "Code", icon: Code2 },
  { href: "/open", label: "Open", icon: ShieldCheck },
] as const;

export function MobileNav({ pathname }: { pathname: string }) {
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-hairline-strong/70 bg-canvas/88 px-[env(safe-area-inset-left)] pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden"
      aria-label="Mobile navigation"
    >
      {MOBILE_ITEMS.map((item) => {
        const selected =
          item.href === "/"
            ? pathname === "/" || pathname === "/txt-share"
            : pathname === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`relative flex min-h-[58px] flex-col items-center justify-center gap-1 text-[10px] font-medium transition-colors ${
              selected ? "text-primary" : "text-muted"
            }`}
          >
            {selected && (
              <motion.span
                layoutId="mobile-tab"
                className="absolute top-0 h-[2px] w-8 rounded-full bg-[#10b981]"
              />
            )}
            <item.icon
              size={17}
              strokeWidth={1.6}
              className={selected ? "text-[#10b981]" : ""}
            />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
