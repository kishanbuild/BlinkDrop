"use client";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ChevronDown, Flame, KeyRound, LockKeyhole, Mail, ShieldCheck } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { Switch } from "@/components/ui/Controls";
import type { DropOptions, Expiry } from "./uploader";
import { SPRING_SMOOTH, SPRING_SNAPPY } from "@/lib/motion";

const EXPIRY_OPTIONS: Expiry[] = ["1h", "24h", "7d", "30d"];

export function useRuntimeConfig() {
  const [config, setConfig] = useState({
    passkeys: false,
    invites: false,
    storageProvider: "local",
    realtime: false,
  });
  useEffect(() => {
    void fetch("/api/config")
      .then((response) => response.json())
      .then((value) => setConfig(value as typeof config))
      .catch(() => undefined);
  }, []);
  return config;
}

export function ExpiryControl({
  value,
  onChange,
  burn,
  onBurn,
  layoutScope = "expiry-pill",
}: {
  value: Expiry;
  onChange: (value: Expiry) => void;
  burn: boolean;
  onBurn: (value: boolean) => void;
  layoutScope?: string;
}) {
  return (
    <div className="space-y-3">
      <div>
        <span className="block text-[11px] font-medium text-secondary">Expires after</span>
        <div
          role="radiogroup"
          aria-label="Expiration time"
          className="mt-2 inline-flex rounded-lg border border-hairline bg-canvas p-1"
        >
          {EXPIRY_OPTIONS.map((ttl) => {
            const active = value === ttl;
            return (
              <button
                key={ttl}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => onChange(ttl)}
                className={`relative h-7 rounded-md px-3 text-[11px] transition-[color,transform] duration-150 ease-[var(--ease-out)] active:scale-[0.96] ${
                  active ? "font-medium text-primary" : "text-muted hover:text-secondary"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId={layoutScope}
                    transition={SPRING_SNAPPY}
                    className="absolute inset-0 rounded-md border border-hairline bg-elevated"
                  />
                )}
                <span className="numeric relative">{ttl}</span>
              </button>
            );
          })}
        </div>
      </div>
      <div className="flex items-center justify-between gap-3 rounded-lg border border-hairline bg-canvas px-3 py-2.5">
        <span className="flex items-center gap-2 text-[12px] text-secondary">
          <Flame size={13} strokeWidth={1.5} style={{ color: burn ? "var(--warning)" : undefined }} />
          Burn after 1 view
        </span>
        <Switch checked={burn} onChange={onBurn} label="Burn after one view" />
      </div>
    </div>
  );
}

export function SecurityToggles({
  options,
  setOptions,
  config,
}: {
  options: DropOptions;
  setOptions: (options: DropOptions) => void;
  config: { passkeys: boolean; invites: boolean };
}) {
  const gated = options.passkeyEnabled || options.inviteEnabled;
  return (
    <div className="space-y-3">
      <AccessToggle
        icon={<LockKeyhole size={14} strokeWidth={1.5} />}
        label="End-to-End Encrypted"
        hint="#k= URL key · zero knowledge"
        checked={options.encrypted && !gated}
        disabled={gated}
        onChange={(encrypted) => setOptions({ ...options, encrypted })}
      >
        <p className="m-0 text-[11px] leading-relaxed text-muted">
          The key remains in the URL fragment, which browsers never send to BlinkDrop.
        </p>
      </AccessToggle>
      <AccessToggle
        icon={<KeyRound size={14} strokeWidth={1.5} />}
        label="Password / Passphrase"
        hint="PBKDF2 · 210,000 rounds"
        checked={options.passphraseEnabled}
        disabled={!options.encrypted || gated}
        onChange={(passphraseEnabled) => setOptions({ ...options, passphraseEnabled, encrypted: true })}
      >
        <input
          type="password"
          value={options.passphrase}
          onChange={(event) => setOptions({ ...options, passphrase: event.target.value })}
          className="input-well mt-2"
          placeholder="At least 8 characters"
          autoComplete="new-password"
          aria-label="Drop passphrase"
        />
      </AccessToggle>
      <AccessToggle
        icon={<KeyRound size={14} strokeWidth={1.5} />}
        label="Passkey (WebAuthn)"
        hint={config.passkeys ? "Server-gated · configured" : "Requires server WebAuthn setup"}
        checked={options.passkeyEnabled}
        disabled={!config.passkeys}
        warning
        onChange={(passkeyEnabled) =>
          setOptions({
            ...options,
            passkeyEnabled,
            inviteEnabled: false,
            encrypted: passkeyEnabled ? false : options.encrypted,
          })
        }
      >
        <p className="m-0 text-[11px] leading-relaxed text-muted">
          Identity is verified on the server before a 60-second signed object URL is issued.
        </p>
      </AccessToggle>
      <AccessToggle
        icon={<Mail size={14} strokeWidth={1.5} />}
        label="Selective Users (Email / Invite)"
        hint={config.invites ? "Server-gated · OTP provider ready" : "Requires email provider env vars"}
        checked={options.inviteEnabled}
        disabled={!config.invites}
        warning
        onChange={(inviteEnabled) =>
          setOptions({
            ...options,
            inviteEnabled,
            passkeyEnabled: false,
            encrypted: inviteEnabled ? false : options.encrypted,
          })
        }
      >
        <input
          value={options.allowedEmails}
          onChange={(event) => setOptions({ ...options, allowedEmails: event.target.value })}
          className="input-well mt-2"
          placeholder="alice@example.com, bob@example.com"
          aria-label="Invited email addresses"
        />
      </AccessToggle>
    </div>
  );
}

export function DropControls({
  options,
  setOptions,
  compact = false,
}: {
  options: DropOptions;
  setOptions: (options: DropOptions) => void;
  compact?: boolean;
}) {
  const config = useRuntimeConfig();
  const [open, setOpen] = useState(!compact);
  const reduced = useReducedMotion();

  return (
    <div className="rounded-xl border border-hairline bg-surface p-3.5">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        className="flex w-full items-center justify-between rounded-md py-0.5 text-left outline-none focus-visible:ring-1 focus-visible:ring-hairline-strong"
      >
        <span className="flex items-center gap-2 text-[12px] font-medium text-primary">
          <ShieldCheck size={14} strokeWidth={1.5} />
          Security &amp; access
        </span>
        <ChevronDown
          size={14}
          className={`text-muted transition-transform duration-200 ease-[var(--ease-out)] ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={reduced ? { opacity: 0 } : { height: 0, opacity: 0 }}
            animate={reduced ? { opacity: 1 } : { height: "auto", opacity: 1 }}
            exit={reduced ? { opacity: 0 } : { height: 0, opacity: 0 }}
            transition={reduced ? { duration: 0.12 } : SPRING_SMOOTH}
            className="overflow-hidden"
          >
            <div className="space-y-4 pt-4">
              <ExpiryControl
                value={options.ttl}
                onChange={(ttl) => setOptions({ ...options, ttl })}
                burn={options.burn}
                onBurn={(burn) => setOptions({ ...options, burn })}
              />
              <div className="h-px bg-hairline" />
              <SecurityToggles options={options} setOptions={setOptions} config={config} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function AccessToggle({
  icon,
  label,
  hint,
  checked,
  onChange,
  disabled,
  warning,
  children,
}: {
  icon: ReactNode;
  label: string;
  hint: string;
  checked: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
  warning?: boolean;
  children: ReactNode;
}) {
  const reduced = useReducedMotion();
  return (
    <div className={disabled ? "opacity-45" : ""}>
      <div className="flex items-center gap-3">
        <span style={{ color: warning && checked ? "var(--warning)" : "var(--text-secondary)" }}>
          {icon}
        </span>
        <div className="min-w-0 flex-1">
          <p className="m-0 text-[12px] font-medium text-primary">{label}</p>
          <p className="m-0 mt-0.5 truncate text-[10.5px] text-muted">{hint}</p>
        </div>
        <Switch checked={checked} onChange={onChange} label={label} disabled={disabled} />
      </div>
      <AnimatePresence initial={false}>
        {checked && (
          <motion.div
            initial={reduced ? { opacity: 0 } : { height: 0, opacity: 0 }}
            animate={reduced ? { opacity: 1 } : { height: "auto", opacity: 1 }}
            exit={reduced ? { opacity: 0 } : { height: 0, opacity: 0 }}
            transition={reduced ? { duration: 0.12 } : SPRING_SMOOTH}
            className="overflow-hidden"
          >
            <div className="pl-7 pt-2">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
