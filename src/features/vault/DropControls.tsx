"use client";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown, Flame, KeyRound, LockKeyhole, Mail, ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { Switch } from "@/components/ui/Controls";
import type { DropOptions, Expiry } from "./uploader";
import { SPRING_SMOOTH, SPRING_SNAPPY } from "@/lib/motion";

export function useRuntimeConfig() {
  const [config, setConfig] = useState({ passkeys: false, invites: false, storageProvider: "local", realtime: false });
  useEffect(() => { void fetch("/api/config").then((response) => response.json()).then((value) => setConfig(value as typeof config)).catch(() => undefined); }, []);
  return config;
}

export function ExpiryControl({ value, onChange, burn, onBurn }: { value: Expiry; onChange: (value: Expiry) => void; burn: boolean; onBurn: (value: boolean) => void }) {
  return <div className="space-y-3"><div><span className="eyebrow">EXPIRES AFTER</span><div className="mt-2 inline-flex rounded-lg border border-hairline bg-canvas p-1">{(["24h","7d","30d"] as Expiry[]).map((ttl) => <button key={ttl} onClick={() => onChange(ttl)} className={`relative h-7 rounded-md px-3 text-[11px] ${value === ttl ? "text-primary" : "text-muted"}`}>{value === ttl && <motion.span layoutId="expiry-pill" transition={SPRING_SNAPPY} className="absolute inset-0 rounded-md border border-hairline bg-elevated"/>}<span className="numeric relative">{ttl}</span></button>)}<button onClick={() => onChange("1h")} className={`numeric h-7 rounded-md px-2 text-[10px] ${value === "1h" ? "bg-elevated text-primary" : "text-muted"}`}>1h</button></div></div>
    <div className="flex items-center justify-between gap-3 rounded-lg border border-hairline bg-canvas px-3 py-2.5"><span className="flex items-center gap-2 text-[11px] text-secondary"><Flame size={13} strokeWidth={1.5} style={{ color: burn ? "var(--warning)" : undefined }}/>Burn after 1 view</span><Switch checked={burn} onChange={onBurn} label="Burn after one view"/></div>
  </div>;
}

export function DropControls({ options, setOptions, compact = false }: { options: DropOptions; setOptions: (options: DropOptions) => void; compact?: boolean }) {
  const config = useRuntimeConfig(); const [open, setOpen] = useState(!compact);
  const gated = options.passkeyEnabled || options.inviteEnabled;
  return <div className="rounded-xl border border-hairline bg-surface p-3.5">
    <button onClick={() => setOpen((value) => !value)} className="flex w-full items-center justify-between text-left"><span className="flex items-center gap-2 text-[12px] font-medium"><ShieldCheck size={14} strokeWidth={1.5}/>Security & access</span><ChevronDown size={14} className={`text-muted transition-transform ${open ? "rotate-180" : ""}`}/></button>
    <AnimatePresence initial={false}>{open && <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={SPRING_SMOOTH} className="overflow-hidden"><div className="space-y-3 pt-4">
      <ExpiryControl value={options.ttl} onChange={(ttl) => setOptions({ ...options, ttl })} burn={options.burn} onBurn={(burn) => setOptions({ ...options, burn })}/>
      <div className="h-px bg-hairline"/>
      <AccessToggle icon={<LockKeyhole size={14} strokeWidth={1.5}/>} label="End-to-End Encrypted" hint="#k= URL key · zero knowledge" checked={options.encrypted && !gated} disabled={gated} onChange={(encrypted) => setOptions({ ...options, encrypted })}>
        <p className="m-0 text-[10px] leading-relaxed text-muted">The key remains in the URL fragment, which browsers never send to BlinkDrop.</p>
      </AccessToggle>
      <AccessToggle icon={<KeyRound size={14} strokeWidth={1.5}/>} label="Password / Passphrase" hint="PBKDF2 · 210,000 rounds" checked={options.passphraseEnabled} disabled={!options.encrypted || gated} onChange={(passphraseEnabled) => setOptions({ ...options, passphraseEnabled, encrypted: true })}>
        <input type="password" value={options.passphrase} onChange={(event) => setOptions({ ...options, passphrase: event.target.value })} className="input-well mt-2" placeholder="At least 8 characters" autoComplete="new-password" aria-label="Drop passphrase"/>
      </AccessToggle>
      <AccessToggle icon={<KeyRound size={14} strokeWidth={1.5}/>} label="Passkey (WebAuthn)" hint={config.passkeys ? "Server-gated · configured" : "Setup required · currently unavailable"} checked={options.passkeyEnabled} disabled={!config.passkeys} warning onChange={(passkeyEnabled) => setOptions({ ...options, passkeyEnabled, inviteEnabled: false, encrypted: passkeyEnabled ? false : options.encrypted })}>
        <p className="m-0 text-[10px] leading-relaxed text-muted">Identity is verified on the server before a 60-second signed object URL is issued.</p>
      </AccessToggle>
      <AccessToggle icon={<Mail size={14} strokeWidth={1.5}/>} label="Selective Users (Email / Invite)" hint={config.invites ? "Server-gated · OTP provider ready" : "Set email provider env vars to enable"} checked={options.inviteEnabled} disabled={!config.invites} warning onChange={(inviteEnabled) => setOptions({ ...options, inviteEnabled, passkeyEnabled: false, encrypted: inviteEnabled ? false : options.encrypted })}>
        <input value={options.allowedEmails} onChange={(event) => setOptions({ ...options, allowedEmails: event.target.value })} className="input-well mt-2" placeholder="alice@example.com, bob@example.com" aria-label="Invited email addresses"/>
      </AccessToggle>
    </div></motion.div>}</AnimatePresence>
  </div>;
}

function AccessToggle({ icon, label, hint, checked, onChange, disabled, warning, children }: { icon: React.ReactNode; label: string; hint: string; checked: boolean; onChange: (value: boolean) => void; disabled?: boolean; warning?: boolean; children: React.ReactNode }) {
  return <div className={`${disabled ? "opacity-50" : ""}`}><div className="flex items-center gap-3"><span style={{ color: warning && checked ? "var(--warning)" : "var(--text-secondary)" }}>{icon}</span><div className="min-w-0 flex-1"><p className="m-0 text-[11px] font-medium text-primary">{label}</p><p className="m-0 mt-0.5 truncate text-[9px] text-muted">{hint}</p></div><Switch checked={checked} onChange={onChange} label={label} disabled={disabled}/></div><AnimatePresence initial={false}>{checked && <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={SPRING_SMOOTH} className="overflow-hidden"><div className="pl-7 pt-2">{children}</div></motion.div>}</AnimatePresence></div>;
}
