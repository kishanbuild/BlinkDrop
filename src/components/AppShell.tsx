"use client";

import dynamic from "next/dynamic";
import { usePathname, useRouter } from "next/navigation";
import {
  Braces,
  Code2,
  Compass,
  Download,
  Files,
  History,
  Moon,
  QrCode,
  Radio,
  Scale,
  ShieldCheck,
  Sun,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { CommandPalette, type CommandItem } from "@/components/motion/command-palette";
import { useApp } from "@/components/providers";
import { readStorage, writeStorage } from "@/lib/storage";
import { SiteNavbar } from "@/components/shell/SiteNavbar";
import { SiteFooter } from "@/components/shell/SiteFooter";
import { MobileNav } from "@/components/shell/MobileNav";
import { InstallBanner, IosInstallModal } from "@/components/shell/InstallBanner";

const TransferDrawer = dynamic(
  () => import("@/components/shell/TransferDrawer").then((mod) => mod.TransferDrawer),
  { ssr: false },
);

const INSTALL_DISMISSED_KEY = "blinkdrop:install-banner-dismissed";
const THEME_KEY = "blinkdrop:theme";

type InstallEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: string }>;
};

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { transfers, setDrawerOpen, toast } = useApp();

  const [paletteOpen, setPaletteOpen] = useState(false);
  const [light, setLight] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [installEvent, setInstallEvent] = useState<InstallEvent | null>(null);
  const [standalone, setStandalone] = useState(false);
  const [showInstallBanner, setShowInstallBanner] = useState(false);
  const [iosGuide, setIosGuide] = useState(false);

  const activeTransfer = transfers.some((item) => item.status === "active");

  const dismissInstallBanner = useCallback(() => {
    setShowInstallBanner(false);
    writeStorage(INSTALL_DISMISSED_KEY, "1");
  }, []);

  const toggleTheme = useCallback(() => {
    const next = !document.documentElement.classList.contains("light");
    document.documentElement.classList.toggle("light", next);
    document.documentElement.classList.toggle("dark", !next);
    writeStorage(THEME_KEY, next ? "light" : "dark");
    setLight(next);
  }, []);

  const install = useCallback(async () => {
    setShowInstallBanner(false);
    writeStorage(INSTALL_DISMISSED_KEY, "1");
    if (installEvent) {
      await installEvent.prompt();
      const result = await installEvent.userChoice;
      if (result.outcome === "accepted") setInstallEvent(null);
    } else {
      setIosGuide(true);
    }
  }, [installEvent]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const media = window.matchMedia("(display-mode: standalone)");
    const isStandalone = () =>
      media.matches || Boolean((navigator as Navigator & { standalone?: boolean }).standalone);
    const updateStandalone = () => setStandalone(isStandalone());

    const hydrateTimer = window.setTimeout(() => {
      setLight(document.documentElement.classList.contains("light"));
      updateStandalone();
    }, 0);

    const dismissed = readStorage(INSTALL_DISMISSED_KEY) === "1";
    const bannerTimer =
      !dismissed && !isStandalone()
        ? window.setTimeout(() => setShowInstallBanner(true), 900)
        : undefined;

    const onBeforeInstall = (event: Event) => {
      event.preventDefault();
      setInstallEvent(event as InstallEvent);
    };
    const onInstalled = () => {
      setInstallEvent(null);
      setShowInstallBanner(false);
      setStandalone(true);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !paletteOpen) {
        setIosGuide(false);
        setDrawerOpen(false);
      }
    };
    const onSwUpdate = (event: Event) => {
      const registration = (event as CustomEvent<ServiceWorkerRegistration>).detail;
      toast({
        title: "Update available — Reload",
        description:
          "A new offline shell is ready. Active transfers should finish before reloading.",
        persistent: true,
        actions: [
          {
            label: "Reload",
            onClick: () => {
              registration.waiting?.postMessage({ type: "SKIP_WAITING" });
              window.setTimeout(() => location.reload(), 120);
            },
          },
        ],
      });
    };

    media.addEventListener("change", updateStandalone);
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("blinkdrop:sw-update", onSwUpdate);

    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      void navigator.serviceWorker
        .register("/sw.js")
        .then((registration) => {
          registration.addEventListener("updatefound", () => {
            const worker = registration.installing;
            worker?.addEventListener("statechange", () => {
              if (worker.state === "installed" && navigator.serviceWorker.controller) {
                window.dispatchEvent(
                  new CustomEvent("blinkdrop:sw-update", { detail: registration }),
                );
              }
            });
          });
        })
        .catch(() => undefined);
    }

    return () => {
      window.clearTimeout(hydrateTimer);
      if (bannerTimer) window.clearTimeout(bannerTimer);
      media.removeEventListener("change", updateStandalone);
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("blinkdrop:sw-update", onSwUpdate);
    };
  }, [paletteOpen, setDrawerOpen, toast]);

  const commands = useMemo<CommandItem[]>(
    () => [
      {
        id: "nearby",
        label: "Nearby (P2P)",
        group: "Workspaces",
        hint: "G N",
        keywords: ["webrtc", "lan", "wifi", "radar", "airdrop", "direct"],
        icon: Radio,
        onSelect: () => router.push("/nearby"),
      },
      {
        id: "global-link",
        label: "Global Link",
        group: "Workspaces",
        hint: "G H",
        keywords: ["drop", "upload", "files", "folders", "home", "vault"],
        icon: Files,
        onSelect: () => router.push("/"),
      },
      {
        id: "code-studio",
        label: "Code Studio",
        group: "Workspaces",
        hint: "G C",
        keywords: ["snippet", "codemirror", "pastebin", "syntax", "typescript", "python"],
        icon: Code2,
        onSelect: () => router.push("/code-snippets"),
      },
      {
        id: "markdown-studio",
        label: "Markdown Studio",
        group: "Workspaces",
        hint: "G M",
        keywords: ["notes", "txt", "gfm", "editor", "preview", "notepad"],
        icon: Braces,
        onSelect: () => router.push("/txt-share"),
      },
      {
        id: "decrypt-viewer",
        label: "Decrypt Viewer",
        group: "Workspaces",
        hint: "G O",
        keywords: ["open", "unlock", "blinkdrop", "offline", "aes", "decrypt"],
        icon: ShieldCheck,
        onSelect: () => router.push("/open"),
      },
      {
        id: "pair-qr",
        label: "Pair with Code / QR",
        group: "Actions",
        keywords: ["qr", "6-digit", "room", "scan", "camera", "pair"],
        icon: QrCode,
        onSelect: () => router.push("/nearby?pair=1"),
      },
      {
        id: "history",
        label: "Transfer History",
        group: "Actions",
        keywords: ["queue", "revoke", "recent", "logs"],
        icon: History,
        badge:
          transfers.length > 0 ? (
            <span className="numeric rounded-full border border-hairline bg-canvas px-1.5 py-0.5 text-[10px] text-muted">
              {transfers.length}
            </span>
          ) : undefined,
        onSelect: () => setDrawerOpen(true),
      },
      {
        id: "theme",
        label: light ? "Switch to Dark Theme" : "Switch to Light Theme",
        group: "Actions",
        keywords: ["dark", "light", "appearance", "theme", "mode"],
        icon: light ? Moon : Sun,
        onSelect: toggleTheme,
      },
      {
        id: "install",
        label: "Install BlinkDrop App",
        group: "Actions",
        keywords: ["pwa", "offline", "desktop", "home screen", "install"],
        icon: Download,
        onSelect: () => void install(),
      },
      {
        id: "security",
        label: "Security & Trust Matrix",
        group: "Resources",
        keywords: ["crypto", "blkd", "aes-256-gcm", "threat", "passkey"],
        icon: ShieldCheck,
        onSelect: () => router.push("/security"),
      },
      {
        id: "guides",
        label: "Device Transfer Guides",
        group: "Resources",
        keywords: ["iphone", "windows", "android", "mac", "pc", "guide"],
        icon: Compass,
        onSelect: () => router.push("/transfer/iphone-to-windows"),
      },
      {
        id: "compare",
        label: "Compare Alternatives",
        group: "Resources",
        keywords: ["pairdrop", "airdrop", "snapdrop", "wetransfer", "whatsapp"],
        icon: Scale,
        onSelect: () => router.push("/alternatives/pairdrop"),
      },
    ],
    [router, transfers.length, setDrawerOpen, light, toggleTheme, install],
  );

  return (
    <>
      <SiteNavbar
        pathname={pathname}
        scrolled={scrolled}
        activeTransfer={activeTransfer}
        light={light}
        standalone={standalone}
        onOpenPalette={() => setPaletteOpen(true)}
        onOpenHistory={() => setDrawerOpen(true)}
        onToggleTheme={toggleTheme}
        onInstall={() => void install()}
      />
      {children}
      <SiteFooter />
      <MobileNav pathname={pathname} />
      <TransferDrawer />
      <InstallBanner
        open={showInstallBanner && !standalone}
        onInstall={() => void install()}
        onDismiss={dismissInstallBanner}
      />
      <IosInstallModal open={iosGuide} onClose={() => setIosGuide(false)} />
      <CommandPalette
        open={paletteOpen}
        onOpenChange={setPaletteOpen}
        shortcut="k"
        recent="blinkdrop:palette:recent"
        placeholder="Jump to a workspace, action, or guide…"
        items={commands}
      />
    </>
  );
}
