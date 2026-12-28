import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { BlinkDropMark } from "@/components/visuals/BlinkDropMark";
import {
  AUTHOR_HANDLE,
  AUTHOR_NAME,
  GITHUB_PROFILE_URL,
  GITHUB_REPO_URL,
  SITE_NAME,
  X_PROFILE_URL,
} from "@/lib/site";
import { GithubIcon, XIcon } from "./SocialIcons";

const FOOTER_WORKSPACES = [
  { href: "/nearby", label: "Nearby (P2P)" },
  { href: "/", label: "Global Link" },
  { href: "/code-snippets", label: "Code Studio" },
  { href: "/txt-share", label: "Markdown Studio" },
  { href: "/open", label: "Decrypt Viewer" },
] as const;

const FOOTER_RESOURCES = [
  { href: "/security", label: "Security & Trust" },
  { href: "/transfer/iphone-to-windows", label: "iPhone to Windows" },
  { href: "/transfer/android-to-mac", label: "Android to Mac" },
  { href: "/use-cases/share-env-and-secrets", label: "Share .env & Secrets" },
  { href: "/alternatives/pairdrop", label: "Compare Tools" },
] as const;

export function SiteFooter() {
  return (
    <footer className="below-fold relative mt-20 overflow-hidden border-t border-hairline bg-canvas px-5 pt-14 md:px-8 md:pt-16">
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
          <div className="max-w-[320px]">
            <Link
              href="/"
              className="inline-flex items-center gap-2.5 transition-opacity duration-150 hover:opacity-85"
            >
              <BlinkDropMark size={26} />
              <span className="text-[16px] font-semibold tracking-[-.035em] text-primary">
                {SITE_NAME}
              </span>
            </Link>
            <p className="mb-0 mt-3.5 text-pretty text-[12.5px] leading-6 text-secondary">
              Direct peer-to-peer transfer and zero-knowledge encrypted drops. Built for speed,
              privacy, and zero friction across any OS.
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-2" aria-label="Social links">
              <a
                href={GITHUB_PROFILE_URL}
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
                href={X_PROFILE_URL}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Kishan on X"
                className="group inline-flex h-8 items-center gap-2 rounded-lg border border-hairline bg-surface px-3 text-[11.5px] font-medium text-secondary transition-[border-color,color,background-color,transform] duration-150 ease-[var(--ease-out)] hover:border-hairline-strong hover:bg-hover hover:text-primary active:scale-[0.97]"
              >
                <XIcon size={12} />
                <span>{AUTHOR_HANDLE}</span>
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

          <div>
            <h3 className="m-0 text-[11.5px] font-semibold tracking-[-.01em] text-primary">
              Project
            </h3>
            <ul className="mb-0 mt-4 list-none space-y-2.5 p-0 text-[12.5px]">
              <li>
                <a
                  href={GITHUB_REPO_URL}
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
                  href={GITHUB_PROFILE_URL}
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
                  href={X_PROFILE_URL}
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

        <div className="flex flex-col gap-3 border-t border-hairline py-6 text-[11.5px] text-muted sm:flex-row sm:items-center sm:justify-between">
          <p className="m-0">
            © 2026 {SITE_NAME} · Built by{" "}
            <a
              href={GITHUB_PROFILE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-secondary transition-colors duration-150 hover:text-primary"
            >
              {AUTHOR_NAME}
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

      <div
        aria-hidden="true"
        className="pointer-events-none select-none overflow-hidden text-center font-semibold leading-[0.82] tracking-[-.06em] text-primary opacity-[0.032]"
        style={{ fontSize: "clamp(4.5rem, 16vw, 13.5rem)" }}
      >
        {SITE_NAME}
      </div>
    </footer>
  );
}
