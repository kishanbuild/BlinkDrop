"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { Command, Download, History, Link2, Moon, Radio, Sun } from "lucide-react";
import { BlinkDropMark } from "@/components/visuals/BlinkDropMark";
import { SPRING_SNAPPY } from "@/lib/motion";

const NAV_MODES = [
  { href: "/nearby", label: "Nearby P2P", icon: Radio },
  { href: "/", label: "Global Link", icon: Link2 },
] as const;

export function SiteNavbar({
  pathname,
  scrolled,
  activeTransfer,
  light,
  standalone,
  onOpenPalette,
  onOpenHistory,
  onToggleTheme,
  onInstall,
}: {
  pathname: string;
  scrolled: boolean;
  activeTransfer: boolean;
  light: boolean;
  standalone: boolean;
  onOpenPalette: () => void;
  onOpenHistory: () => void;
  onToggleTheme: () => void;
  onInstall: () => void;
}) {
  return (
    <header
      className="sticky top-0 z-40 px-3 pt-2.5 transition-[padding] duration-200 ease-[var(--ease-out)] md:px-6"
      style={{ paddingTop: "max(0.625rem, env(safe-area-inset-top))" }}
    >
      <div
        className={`relative mx-auto flex h-[56px] max-w-6xl items-center justify-between gap-3 rounded-2xl border px-3 transition-[background-color,border-color,box-shadow,backdrop-filter] duration-200 ease-[var(--ease-out)] md:px-4 ${
          scrolled
            ? "border-hairline-strong/80 bg-canvas/82 shadow-[0_14px_40px_-20px_rgba(0,0,0,.78),inset_0_1px_0_rgba(255,255,255,.06)] backdrop-blur-xl"
            : "border-hairline/70 bg-surface/55 shadow-[inset_0_1px_0_rgba(255,255,255,.04)] backdrop-blur-md"
        }`}
      >
        <Link
          href="/"
          className="group flex items-center gap-2.5 rounded-xl px-1.5 py-1 transition-opacity duration-150 hover:opacity-90"
          aria-label="BlinkDrop home"
        >
          <BlinkDropMark size={25} />
          <span className="text-[15px] font-semibold tracking-[-.035em] text-primary">
            Blink
            <span className="text-secondary transition-colors duration-150 group-hover:text-primary">
              Drop
            </span>
          </span>
        </Link>

        <nav
          className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-0.5 rounded-full border border-hairline bg-canvas/85 p-1 backdrop-blur-sm md:flex"
          aria-label="Primary transfer mode"
        >
          {NAV_MODES.map((item) => {
            const selected =
              item.href === "/nearby" ? pathname === "/nearby" : pathname !== "/nearby";
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`relative flex h-8 items-center gap-2 rounded-full px-3.5 text-[12px] font-medium transition-colors duration-150 ${
                  selected ? "text-primary" : "text-muted hover:text-secondary"
                }`}
              >
                {selected && (
                  <motion.span
                    layoutId="primary-mode-pill"
                    transition={SPRING_SNAPPY}
                    className="absolute inset-0 rounded-full border border-hairline-strong bg-elevated shadow-[inset_0_1px_0_rgba(255,255,255,.08)]"
                  />
                )}
                <item.icon
                  className={`relative ${selected ? "text-[#10b981]" : ""}`}
                  size={13}
                  strokeWidth={1.7}
                />
                <span className="relative">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onOpenPalette}
            className="hidden h-8 items-center gap-2 rounded-lg border border-hairline bg-canvas/70 px-2.5 text-[11.5px] text-muted transition-[border-color,color,background-color,transform] duration-150 ease-[var(--ease-out)] hover:border-hairline-strong hover:bg-hover hover:text-primary active:scale-[0.97] sm:flex"
            aria-label="Open command palette"
          >
            <span className="hidden text-[11px] lg:inline">Quick jump</span>
            <kbd>
            <Command size={10.5} strokeWidth={1.6} />
            K
            </kbd>
          </button>

          <button
            type="button"
            onClick={onOpenHistory}
            className="icon-btn relative h-8 w-8"
            aria-label="Open transfer history"
          >
            <History size={16} strokeWidth={1.6} />
            {activeTransfer && (
              <span
                className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full shadow-[0_0_8px_#10b981]"
                style={{ background: "var(--success)" }}
              />
            )}
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            className="icon-btn h-8 w-8"
            aria-label={light ? "Use dark theme" : "Use light theme"}
          >
            {light ? <Moon size={15} strokeWidth={1.6} /> : <Sun size={15} strokeWidth={1.6} />}
          </button>

          {!standalone && (
            <button
              type="button"
              onClick={onInstall}
              className="ml-1 hidden min-h-8 items-center gap-1.5 rounded-lg border border-hairline-strong bg-primary px-3 text-[11.5px] font-medium text-canvas transition-[opacity,transform] duration-150 ease-[var(--ease-out)] hover:opacity-90 active:scale-[0.97] lg:flex"
            >
              <Download size={12} strokeWidth={1.8} />
              Install
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
