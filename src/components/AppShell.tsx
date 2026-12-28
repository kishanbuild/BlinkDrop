"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, Braces, ChevronRight, Code2, Command, Download, FilePlus2, Files, History, Link2, Moon, QrCode, Radio, Search, Send, ShieldCheck, Sun, Trash2, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { BlinkDropMark } from "@/components/visuals/BlinkDropMark";
import { QrFrame } from "@/components/visuals/QrFrame";
import { useApp, type Transfer } from "@/components/providers";
import { SPRING_SMOOTH, SPRING_SNAPPY } from "@/lib/motion";
import { formatBytes, formatDuration } from "@/lib/share";

function GithubIcon({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
    </svg>
  );
}

function XIcon({ size = 13 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231 5.45-6.231Zm-1.161 17.52h1.833L7.084 4.126H5.117l11.966 15.644Z" />
    </svg>
  );
}

const NAV_MODES = [
  { href: "/nearby", label: "Nearby P2P", icon: Radio },
  { href: "/", label: "Global Link", icon: Link2 },
];
const FOOTER_WORKSPACES = [
  { href: "/nearby", label: "Nearby (P2P)" },
  { href: "/", label: "Global Link" },
  { href: "/code-snippets", label: "Code Studio" },
  { href: "/txt-share", label: "Markdown Studio" },
  { href: "/open", label: "Decrypt Viewer" },
];
const FOOTER_RESOURCES = [
  { href: "/security", label: "Security & Trust" },
  { href: "/transfer/iphone-to-windows", label: "iPhone to Windows" },
  { href: "/transfer/android-to-mac", label: "Android to Mac" },
  { href: "/use-cases/share-env-and-secrets", label: "Share .env & Secrets" },
  { href: "/alternatives/pairdrop", label: "Compare Tools" },
];
type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname(); const router = useRouter();
  const { transfers, setDrawerOpen, toast } = useApp();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [light, setLight] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [installEvent, setInstallEvent] = useState<InstallEvent | null>(null);
  const [standalone, setStandalone] = useState(false);
  const [iosGuide, setIosGuide] = useState(false);
  const active = transfers.some((item) => item.status === "active");
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  const toggleTheme = useCallback(() => {
    const next = !document.documentElement.classList.contains("light");
    document.documentElement.classList.toggle("light", next); document.documentElement.classList.toggle("dark", !next);
    localStorage.setItem("blinkdrop:theme", next ? "light" : "dark"); setLight(next);
  }, []);
  const install = useCallback(async () => {
    if (installEvent) { await installEvent.prompt(); const result = await installEvent.userChoice; if (result.outcome === "accepted") setInstallEvent(null); }
    else setIosGuide(true);
  }, [installEvent]);
  useEffect(() => {
    const media = window.matchMedia("(display-mode: standalone)"); const update = () => setStandalone(media.matches || Boolean((navigator as Navigator & { standalone?: boolean }).standalone));
    const hydrateTimer = window.setTimeout(() => { setLight(document.documentElement.classList.contains("light")); update(); }, 0); media.addEventListener("change", update);
    const beforeInstall = (event: Event) => { event.preventDefault(); setInstallEvent(event as InstallEvent); };
    window.addEventListener("beforeinstallprompt", beforeInstall);
    const key = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") { event.preventDefault(); setPaletteOpen((open) => !open); }
      if (event.key === "Escape") { setPaletteOpen(false); setIosGuide(false); setDrawerOpen(false); }
    };
    window.addEventListener("keydown", key);
    const swUpdate = (event: Event) => { const registration = (event as CustomEvent<ServiceWorkerRegistration>).detail; toast({ title: "Update available — Reload", description: "A new offline shell is ready. Active transfers should finish before reloading.", persistent: true, actions: [{ label: "Reload", onClick: () => { registration.waiting?.postMessage({ type: "SKIP_WAITING" }); window.setTimeout(() => location.reload(), 120); } }] }); };
    window.addEventListener("blinkdrop:sw-update", swUpdate);
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) void navigator.serviceWorker.register("/sw.js").then((registration) => registration.addEventListener("updatefound", () => {
      const worker = registration.installing; worker?.addEventListener("statechange", () => { if (worker.state === "installed" && navigator.serviceWorker.controller) window.dispatchEvent(new CustomEvent("blinkdrop:sw-update", { detail: registration })); });
    })).catch(() => undefined);
    return () => { window.clearTimeout(hydrateTimer); media.removeEventListener("change", update); window.removeEventListener("beforeinstallprompt", beforeInstall); window.removeEventListener("keydown", key); window.removeEventListener("blinkdrop:sw-update", swUpdate); };
  }, [setDrawerOpen, toast]);
  const commands = useMemo(() => [
    { label: "Nearby (P2P)", hint: "Direct device transfer", icon: Radio, run: () => router.push("/nearby") },
    { label: "Global Files", hint: "Encrypted files and folders", icon: Files, run: () => router.push("/") },
    { label: "Code Snippets", hint: "Seal syntax-highlighted code", icon: Code2, run: () => router.push("/code-snippets") },
    { label: "Markdown Notepad", hint: "Write and preview GFM", icon: Braces, run: () => router.push("/txt-share") },
    { label: "Decrypt Drop", hint: "Open a link or local .blinkdrop", icon: ShieldCheck, run: () => router.push("/open") },
    { label: "Pair with Code / QR", hint: "Cross-network Nearby pairing", icon: QrCode, run: () => router.push("/nearby?pair=1") },
    { label: "Transfer History", hint: `${transfers.length} records`, icon: History, run: () => setDrawerOpen(true) },
    { label: "Toggle Theme", hint: "Zinc dark / paper light", icon: light ? Moon : Sun, run: toggleTheme },
    { label: "Install App", hint: "Standalone offline shell", icon: Download, run: () => void install() },
  ], [router, transfers.length, setDrawerOpen, light, toggleTheme, install]);
  return <>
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
            Blink<span className="text-secondary transition-colors duration-150 group-hover:text-primary">Drop</span>
          </span>
        </Link>

        <nav
          className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-0.5 rounded-full border border-hairline bg-canvas/85 p-1 backdrop-blur-sm md:flex"
          aria-label="Primary transfer mode"
        >
          {NAV_MODES.map((item) => {
            const selected = item.href === "/nearby" ? pathname === "/nearby" : pathname !== "/nearby";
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
            onClick={() => setPaletteOpen(true)}
            className="hidden h-8 items-center gap-2 rounded-lg border border-hairline bg-canvas/70 px-2.5 text-[11.5px] text-muted transition-[border-color,color,background-color,transform] duration-150 ease-[var(--ease-out)] hover:border-hairline-strong hover:bg-hover hover:text-primary active:scale-[0.97] sm:flex"
            aria-label="Open command palette"
          >
            <Command size={12.5} strokeWidth={1.6} />
            <span className="hidden text-[11px] lg:inline">Quick jump</span>
            <kbd>⌘K</kbd>
          </button>

          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="icon-btn relative h-8 w-8"
            aria-label="Open transfer history"
          >
            <History size={16} strokeWidth={1.6} />
            {active && (
              <span
                className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full shadow-[0_0_8px_#10b981]"
                style={{ background: "var(--success)" }}
              />
            )}
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            className="icon-btn h-8 w-8"
            aria-label={light ? "Use dark theme" : "Use light theme"}
          >
            {light ? <Moon size={15} strokeWidth={1.6} /> : <Sun size={15} strokeWidth={1.6} />}
          </button>

          {!standalone && (
            <button
              type="button"
              onClick={() => void install()}
              className="ml-1 hidden min-h-8 items-center gap-1.5 rounded-lg border border-hairline-strong bg-primary px-3 text-[11.5px] font-medium text-canvas transition-[opacity,transform] duration-150 ease-[var(--ease-out)] hover:opacity-90 active:scale-[0.97] lg:flex"
            >
              <Download size={12} strokeWidth={1.8} />
              Install
            </button>
          )}
        </div>
      </div>
    </header>
    {children}
    <footer className="relative mt-20 overflow-hidden border-t border-hairline bg-canvas px-5 pt-14 md:px-8 md:pt-16">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-56 opacity-70"
        style={{
          background:
            "radial-gradient(50% 90% at 50% 0%, rgba(16,185,129,0.08), transparent 72%)",
        }}
      />

      <div className="relative mx-auto max-w-6xl">
        <div className="grid gap-10 pb-12 sm:grid-cols-2 lg:grid-cols-[1.65fr_1fr_1fr_1fr] lg:gap-12">
          {/* Brand column */}
          <div className="max-w-[320px]">
            <Link
              href="/"
              className="inline-flex items-center gap-2.5 transition-opacity duration-150 hover:opacity-85"
            >
              <BlinkDropMark size={26} />
              <span className="text-[16px] font-semibold tracking-[-.035em] text-primary">
                BlinkDrop
              </span>
            </Link>
            <p className="mb-0 mt-3.5 text-pretty text-[12.5px] leading-6 text-secondary">
              Direct peer-to-peer transfer and zero-knowledge encrypted drops. Built for speed,
              privacy, and zero friction across any OS.
            </p>

            {/* Social pills */}
            <div className="mt-5 flex flex-wrap items-center gap-2" aria-label="Social links">
              <a
                href="https://github.com/kishanbuild/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Kishan on GitHub"
                className="group inline-flex h-8 items-center gap-2 rounded-lg border border-hairline bg-surface px-3 text-[11.5px] font-medium text-secondary transition-[border-color,color,background-color,transform] duration-150 ease-[var(--ease-out)] hover:border-hairline-strong hover:bg-hover hover:text-primary active:scale-[0.97]"
              >
                <GithubIcon size={13} />
                <span>GitHub</span>
                <ArrowUpRight
                  size={11}
                  className="text-muted transition-transform duration-150 ease-[var(--ease-out)] group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary"
                />
              </a>
              <a
                href="https://x.com/kishanbuild"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Kishan on X"
                className="group inline-flex h-8 items-center gap-2 rounded-lg border border-hairline bg-surface px-3 text-[11.5px] font-medium text-secondary transition-[border-color,color,background-color,transform] duration-150 ease-[var(--ease-out)] hover:border-hairline-strong hover:bg-hover hover:text-primary active:scale-[0.97]"
              >
                <XIcon size={12} />
                <span>@kishanbuild</span>
                <ArrowUpRight
                  size={11}
                  className="text-muted transition-transform duration-150 ease-[var(--ease-out)] group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary"
                />
              </a>
            </div>

            <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-hairline bg-surface/80 px-2.5 py-1 text-[10px] text-muted">
              <span className="h-1.5 w-1.5 rounded-full bg-[#10b981] shadow-[0_0_8px_rgba(16,185,129,.8)]" />
              <span className="numeric">BLKD v1 · AES-256-GCM · DTLS</span>
            </div>
          </div>

          {/* Workspaces column */}
          <div>
            <h3 className="m-0 text-[11.5px] font-semibold tracking-[-.01em] text-primary">
              Workspaces
            </h3>
            <ul className="mb-0 mt-4 list-none space-y-2.5 p-0 text-[12.5px]">
              {FOOTER_WORKSPACES.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="text-muted transition-colors duration-150 hover:text-primary"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Resources column */}
          <div>
            <h3 className="m-0 text-[11.5px] font-semibold tracking-[-.01em] text-primary">
              Resources
            </h3>
            <ul className="mb-0 mt-4 list-none space-y-2.5 p-0 text-[12.5px]">
              {FOOTER_RESOURCES.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="text-muted transition-colors duration-150 hover:text-primary"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Project column */}
          <div>
            <h3 className="m-0 text-[11.5px] font-semibold tracking-[-.01em] text-primary">
              Project
            </h3>
            <ul className="mb-0 mt-4 list-none space-y-2.5 p-0 text-[12.5px]">
              <li>
                <a
                  href="https://github.com/kishanbuild/BlinkDrop"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-muted transition-colors duration-150 hover:text-primary"
                >
                  Source Code
                  <ArrowUpRight size={11} />
                </a>
              </li>
              <li>
                <a
                  href="https://github.com/kishanbuild/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-muted transition-colors duration-150 hover:text-primary"
                >
                  GitHub Profile
                  <ArrowUpRight size={11} />
                </a>
              </li>
              <li>
                <a
                  href="https://x.com/kishanbuild"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-muted transition-colors duration-150 hover:text-primary"
                >
                  Follow on X
                  <ArrowUpRight size={11} />
                </a>
              </li>
              <li>
                <a
                  href="/llms.txt"
                  className="text-muted transition-colors duration-150 hover:text-primary"
                >
                  llms.txt
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom signature bar */}
        <div className="flex flex-col gap-3 border-t border-hairline py-6 text-[11.5px] text-muted sm:flex-row sm:items-center sm:justify-between">
          <p className="m-0">
            © 2026 BlinkDrop · Built by{" "}
            <a
              href="https://github.com/kishanbuild/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-secondary transition-colors duration-150 hover:text-primary"
            >
              Kishan Patel
            </a>
          </p>
          <div className="flex flex-wrap items-center gap-3 text-[11px]">
            <span>No Sign-Up</span>
            <span aria-hidden="true" className="opacity-50">·</span>
            <span>Client-Side Crypto</span>
            <span aria-hidden="true" className="opacity-50">·</span>
            <span>Offline PWA</span>
          </div>
        </div>
      </div>

      {/* Subtle oversized typographic watermark */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none overflow-hidden text-center font-semibold leading-[0.82] tracking-[-.06em] text-primary opacity-[0.032]"
        style={{ fontSize: "clamp(4.5rem, 16vw, 13.5rem)" }}
      >
        BlinkDrop
      </div>
    </footer>
    <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-hairline-strong/70 bg-canvas/88 px-[env(safe-area-inset-left)] pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden" aria-label="Mobile navigation">{[{ href: "/nearby", label: "Nearby", icon: Radio },{ href: "/", label: "Drop", icon: FilePlus2 },{ href: "/code-snippets", label: "Code", icon: Code2 },{ href: "/open", label: "Open", icon: ShieldCheck }].map((item) => { const selected = item.href === "/" ? pathname === "/" || pathname === "/txt-share" : pathname === item.href; return <Link key={item.href} href={item.href} className={`relative flex min-h-[58px] flex-col items-center justify-center gap-1 text-[10px] font-medium transition-colors ${selected ? "text-primary" : "text-muted"}`}>{selected && <motion.span layoutId="mobile-tab" className="absolute top-0 h-[2px] w-8 rounded-full bg-[#10b981]"/>}<item.icon size={17} strokeWidth={1.6} className={selected ? "text-[#10b981]" : ""}/>{item.label}</Link>; })}</nav>
    <TransferDrawer/>
    <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} commands={commands}/>
    <AnimatePresence>{iosGuide && <Modal onClose={() => setIosGuide(false)} title="Install BlinkDrop"><div className="space-y-4 text-[13px] leading-relaxed text-secondary"><p>If your browser did not show an install prompt, add the app from its share menu.</p><ol className="space-y-3"><li className="flex gap-3"><span className="numeric text-primary">01</span><span>Tap <strong className="text-primary">Share</strong> in Safari or your browser menu.</span></li><li className="flex gap-3"><span className="numeric text-primary">02</span><span>Choose <strong className="text-primary">Add to Home Screen</strong>, then tap Add.</span></li></ol><p className="text-[11px] text-muted">The standalone app includes the offline decryptor and Nearby workspace. Cross-device signaling still requires connectivity.</p></div></Modal>}</AnimatePresence>
  </>;
}

function Modal({ children, onClose, title }: { children: ReactNode; onClose: () => void; title: string }) {
  return <motion.div className="fixed inset-0 z-[80] grid place-items-end bg-black/50 p-0 backdrop-blur-sm md:place-items-center md:p-5" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><motion.section role="dialog" aria-modal="true" aria-label={title} drag="y" dragConstraints={{ top: 0, bottom: 0 }} dragElastic={.18} onDragEnd={(_, info) => { if (info.offset.y > 110 || info.velocity.y > 700) onClose(); }} initial={{ opacity: 0, y: 30, scale: .98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 24, scale: .98 }} transition={SPRING_SMOOTH} className="w-full max-w-md rounded-t-2xl border border-hairline bg-elevated p-5 md:rounded-2xl"><div className="mb-5 flex items-center justify-between"><h2 className="m-0 text-base font-medium tracking-tight">{title}</h2><button onClick={onClose} className="icon-btn" aria-label="Close dialog"><X size={16}/></button></div>{children}</motion.section></motion.div>;
}

function CommandPalette({ open, onClose, commands }: { open: boolean; onClose: () => void; commands: { label: string; hint: string; icon: typeof Radio; run: () => void }[] }) {
  const [query, setQuery] = useState(""); const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => { if (!open) return; const timer = window.setTimeout(() => { setQuery(""); inputRef.current?.focus(); }, 0); return () => window.clearTimeout(timer); }, [open]);
  const filtered = commands.filter((item) => `${item.label} ${item.hint}`.toLowerCase().includes(query.toLowerCase()));
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-[85] flex items-start justify-center bg-black/50 px-4 pt-[14vh] backdrop-blur-sm"
      onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Command palette"
        className="w-full max-w-[540px] overflow-hidden rounded-2xl border border-hairline bg-elevated shadow-2xl"
      >
        <div className="flex items-center gap-3 border-b border-hairline px-4">
          <Search size={16} className="text-muted"/>
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => { if (event.key === "Enter" && filtered[0]) { filtered[0].run(); onClose(); } }}
            placeholder="Jump to a mode or action…"
            className="h-14 flex-1 bg-transparent text-sm outline-none"
            aria-label="Search commands"
          />
          <kbd>Esc</kbd>
        </div>
        <div className="max-h-[360px] overflow-auto p-2">
          {filtered.map((item) => (
            <button
              key={item.label}
              onClick={() => { item.run(); onClose(); }}
              className="group flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left transition-colors duration-100 hover:bg-hover active:scale-[0.99]"
            >
              <item.icon size={16} strokeWidth={1.5} className="text-muted transition-colors duration-100 group-hover:text-primary"/>
              <span className="flex-1">
                <span className="block text-[13px] text-primary">{item.label}</span>
                <span className="mt-0.5 block text-[10px] text-muted">{item.hint}</span>
              </span>
              <ChevronRight size={13} className="text-muted transition-transform duration-150 ease-[var(--ease-out)] group-hover:translate-x-0.5"/>
            </button>
          ))}
          {!filtered.length && <p className="p-8 text-center text-xs text-muted">No matching command.</p>}
        </div>
      </div>
    </div>
  );
}

function TransferDrawer() {
  const { transfers, hydrated, drawerOpen, setDrawerOpen, clearHistory, upsertTransfer, toast } = useApp();
  const [qr, setQr] = useState<string | null>(null);
  const mobileSheet = typeof window !== "undefined" && window.innerWidth < 768;
  const revoke = async (item: Transfer) => {
    if (!item.dropId || !item.deleteToken) return;
    const response = await fetch(`/api/drops/${item.dropId}/revoke`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ deleteToken: item.deleteToken }) });
    if (response.ok) { upsertTransfer({ ...item, status: "revoked", progress: 1 }); toast({ title: "Drop revoked", description: "The object was removed and the short link no longer resolves.", tone: "success" }); }
    else toast({ title: "Could not revoke drop", description: (await response.json() as { error?: string }).error, tone: "error" });
  };
  return <AnimatePresence>{drawerOpen && <motion.div className="fixed inset-0 z-[75] bg-black/45 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={(event) => { if (event.target === event.currentTarget) setDrawerOpen(false); }}><motion.aside role="dialog" aria-modal="true" aria-label="Transfer queue and history" drag={mobileSheet ? "y" : false} dragConstraints={{ top: 0, bottom: 0 }} dragElastic={.18} onDragEnd={(_, info) => { if (mobileSheet && (info.offset.y > 110 || info.velocity.y > 700)) setDrawerOpen(false); }} initial={mobileSheet ? { y: "100%" } : { x: "100%" }} animate={{ x: 0, y: 0 }} exit={mobileSheet ? { y: "100%" } : { x: "100%" }} transition={SPRING_SMOOTH} className="absolute inset-x-0 bottom-0 flex h-[82dvh] flex-col rounded-t-2xl border border-hairline bg-surface md:inset-y-0 md:left-auto md:h-full md:w-[430px] md:rounded-none md:border-y-0 md:border-r-0" style={{}}>
    <div className="mx-auto mt-2 h-1 w-8 rounded-full bg-hairline-strong md:hidden"/>
    <div className="flex h-16 items-center justify-between border-b border-hairline px-5"><div><h2 className="m-0 text-sm font-medium">Transfer Queue</h2><p className="m-0 mt-1 text-[10px] text-muted">Live activity & locally stored creator tokens</p></div><button className="icon-btn" onClick={() => setDrawerOpen(false)} aria-label="Close transfer history"><X size={17}/></button></div>
    <div className="flex-1 overflow-y-auto p-3">{!hydrated ? <div className="space-y-2">{[1,2,3].map((item) => <div key={item} className="h-24 animate-pulse rounded-xl bg-elevated"/>)}</div> : transfers.length ? <motion.div layout className="space-y-2">{transfers.map((item) => <motion.article layout key={item.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="rounded-xl border border-hairline bg-canvas p-3.5"><div className="flex items-start gap-3"><span className="mt-0.5 text-secondary">{item.kind === "vault" ? <Link2 size={16} strokeWidth={1.5}/> : item.kind === "p2p-send" ? <Send size={16} strokeWidth={1.5}/> : <Download size={16} strokeWidth={1.5}/>}</span><div className="min-w-0 flex-1"><div className="flex items-center gap-2"><p className="m-0 truncate text-[12px] font-medium" title={item.name}>{item.name}</p><span className="numeric ml-auto shrink-0 text-[10px] text-muted">{formatBytes(item.size)}</span></div><p className="mb-0 mt-1 truncate text-[10px] text-muted">{item.status === "active" ? <span className="numeric">{Math.round(item.progress * 100)}% {item.speed ? `· ${formatBytes(item.speed)}/s` : ""} {item.eta !== undefined ? `· ${formatDuration(item.eta)} left` : ""}</span> : item.detail || (item.status === "complete" ? "Completed · original bytes preserved" : item.status === "revoked" ? "Revoked by creator" : "Transfer failed")}</p></div></div>
      <div className="mt-3 h-1 overflow-hidden rounded-full bg-elevated"><div className="h-full rounded-full transition-[width] duration-200" style={{ width: `${item.progress * 100}%`, background: item.status === "error" || item.status === "revoked" ? "var(--danger)" : item.status === "complete" ? "var(--success)" : "var(--text-primary)" }}/></div>
      {item.shortUrl && <div className="mt-3 flex flex-wrap gap-1.5"><button className="min-h-7 rounded-md border border-hairline px-2 text-[10px] text-secondary hover:text-primary" onClick={() => void navigator.clipboard.writeText(item.shortUrl || "").then(() => toast({ title: "Link copied", tone: "success" }))}>Copy Link</button><button className="min-h-7 rounded-md border border-hairline px-2 text-[10px] text-secondary hover:text-primary" onClick={() => setQr(qr === item.id ? null : item.id)}>Show QR</button>{item.status !== "revoked" && item.deleteToken && <button className="min-h-7 rounded-md border border-hairline px-2 text-[10px] text-secondary hover:text-primary" style={{ color: "var(--danger)" }} onClick={() => void revoke(item)}>Revoke Drop</button>}</div>}
      {qr === item.id && item.shortUrl && <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="overflow-hidden pt-4 text-center"><QrFrame value={item.shortUrl} size={130}/></motion.div>}
    </motion.article>)}</motion.div> : <div className="grid h-full place-items-center text-center"><div><History size={42} strokeWidth={1} className="mx-auto text-muted"/><p className="mt-4 text-sm text-secondary">No transfers yet</p><p className="mx-auto mt-2 max-w-[240px] text-[11px] leading-relaxed text-muted">Completed drops and their revoke tokens stay in this browser. Nothing here is an account or cloud history.</p></div></div>}</div>
    {transfers.length > 0 && <div className="border-t border-hairline p-3"><button onClick={clearHistory} className="btn-secondary w-full text-[11px]"><Trash2 size={13}/>Clear Local History</button></div>}
  </motion.aside></motion.div>}</AnimatePresence>;
}
