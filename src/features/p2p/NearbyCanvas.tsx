"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence } from "motion/react";
import {
  ArrowDownToLine,
  Check,
  Copy,
  File,
  FilePlus2,
  FolderUp,
  Laptop,
  MessageSquareText,
  Pencil,
  QrCode,
  Radio,
  Send,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import { useNearby } from "./useNearby";
import { ModalFrame, PairModal } from "./PairModal";
import { TransferSessionModal } from "./TransferSessionModal";
import { DeviceGlyph, RadarStage } from "@/components/visuals/RadarStage";
import { DeviceNode } from "@/components/visuals/DeviceNode";
import { GlobalDropOverlay } from "@/components/GlobalDropOverlay";
import { Switch } from "@/components/ui/Controls";
import { formatBytes } from "@/lib/share";
import { takeNearbyHandoff } from "./handoff";
import { readDroppedEntry } from "@/lib/file-entry";

const POSITIONS = [
  { left: "20%", top: "19%" },
  { left: "80%", top: "22%" },
  { left: "20%", bottom: "18%" },
  { left: "80%", bottom: "15%" },
  { left: "50%", top: "2%" },
  { left: "50%", bottom: "1%" },
] as const;

export function NearbyCanvas() {
  const nearby = useNearby();
  const [files, setFiles] = useState<File[]>([]);
  const [pendingPeer, setPendingPeer] = useState<string | null>(null);
  const [pairOpen, setPairOpen] = useState(false);
  const [textOpen, setTextOpen] = useState(false);
  const [text, setText] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);
  const folderInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    folderInput.current?.setAttribute("webkitdirectory", "");
    const timer = window.setTimeout(() => {
      const handoff = takeNearbyHandoff();
      if (handoff.length) setFiles(handoff);
      if (new URLSearchParams(location.search).has("pair")) setPairOpen(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const total = files.reduce((sum, file) => sum + file.size, 0);
  const isPairRoom = nearby.room.startsWith("room_");
  const pairCode = isPairRoom ? nearby.room.slice(5) : "";

  const target = (id: string) => {
    const peer = nearby.peers.find((item) => item.id === id);
    if (!peer) return;
    if (!files.length) {
      setPendingPeer(id);
      fileInput.current?.click();
      return;
    }
    nearby.sendTo(peer, { files });
    setFiles([]);
  };

  const onDrop = async (data: DataTransfer) => {
    const entries = Array.from(data.items)
      .map((item) => item.webkitGetAsEntry?.())
      .filter((entry): entry is FileSystemEntry => Boolean(entry));
    const dropped = entries.length
      ? (await Promise.all(entries.map((entry) => readDroppedEntry(entry)))).flat()
      : Array.from(data.files).map((file) => ({ file, path: file.name }));
    const incoming = dropped.map(({ file, path }) => {
      if (path.includes("/")) {
        Object.defineProperty(file, "webkitRelativePath", { value: path });
      }
      return file;
    });
    setFiles((current) => [...current, ...incoming]);
  };

  const sendText = (id: string) => {
    const peer = nearby.peers.find((item) => item.id === id);
    if (peer && text.trim()) {
      nearby.sendTo(peer, { files: [], text });
      setText("");
      setTextOpen(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1080px]">
      <GlobalDropOverlay
        label="Drop to stage for a Nearby peer · no cloud upload"
        onDrop={(data) => void onDrop(data)}
      />

      <div className="mb-6 text-center">
        <div className="mb-4 flex flex-wrap justify-center gap-2">
          <span className="pill" style={{ color: "var(--success)" }}>
            <span className="dot" />
            DTLS encrypted
          </span>
          <span className="pill numeric">
            {nearby.mode === "supabase"
              ? "SUPABASE REALTIME"
              : nearby.mode === "broadcast"
                ? "THIS BROWSER · DEV ADAPTER"
                : "JOINING ROOM"}
          </span>
        </div>
        <h1 className="mb-0 text-balance text-4xl font-medium tracking-[-.05em] md:text-5xl">
          Your devices, in orbit.
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-pretty text-[12px] leading-6 text-secondary">
          Open BlinkDrop on another device on the same Wi-Fi, or pair with a code across networks.
          Files move over a real WebRTC DataChannel.
        </p>
      </div>

      {nearby.signalError && (
        <div
          role="alert"
          className="mx-auto mb-4 flex max-w-[760px] items-start gap-3 rounded-xl border border-red-500/25 bg-red-500/5 p-3 text-left"
        >
          <Radio size={15} className="mt-0.5 shrink-0" style={{ color: "var(--danger)" }} />
          <p className="m-0 text-[10.5px] leading-5 text-secondary">
            <strong className="text-primary">Signaling issue.</strong> {nearby.signalError}
          </p>
        </div>
      )}

      {nearby.mode === "broadcast" && !nearby.signalError && (
        <div className="mx-auto mb-4 flex max-w-[760px] items-start gap-3 rounded-xl border border-amber-500/20 bg-amber-500/5 p-3 text-left">
          <Radio size={15} className="mt-0.5 shrink-0" style={{ color: "var(--warning)" }} />
          <p className="m-0 text-[10px] leading-5 text-secondary">
            <strong className="text-primary">Cross-device signaling is not configured.</strong> This
            fallback genuinely connects tabs in this browser profile only. Set
            NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY for LAN discovery and
            cross-device rooms. No demo peers are shown.
          </p>
        </div>
      )}

      <section className="surface-card relative overflow-hidden rounded-2xl p-2">
        <div className="relative min-h-[560px] overflow-hidden rounded-xl border border-hairline bg-canvas md:min-h-[600px]">
          <div className="absolute left-4 top-4 z-10 flex flex-wrap items-center gap-2 text-[9px] text-muted">
            <span
              className={`dot ${
                nearby.signalError
                  ? "bg-red-500"
                  : nearby.mode !== "connecting"
                    ? "bg-emerald-500"
                    : "bg-amber-500"
              }`}
            />
            {isPairRoom ? (
              <>
                <span className="numeric font-medium text-[#34d399]">
                  PAIR ROOM {pairCode.slice(0, 3)} {pairCode.slice(3)}
                </span>
                <button
                  type="button"
                  onClick={nearby.leavePairRoom}
                  className="inline-flex items-center gap-1 rounded-full border border-hairline bg-surface/90 px-2 py-0.5 text-[9px] text-secondary transition-colors hover:border-hairline-strong hover:text-primary"
                  aria-label="Leave pairing room and return to Wi-Fi room"
                >
                  <X size={9} />
                  Wi-Fi room
                </button>
              </>
            ) : (
              <span className="numeric">
                WI-FI{" "}
                {nearby.room ? `${nearby.room.slice(0, 4)}••••${nearby.room.slice(-3)}` : "RESOLVING"}
              </span>
            )}
          </div>
          <div className="absolute right-4 top-4 z-10 text-right">
            <p className="numeric m-0 text-[9px] text-muted">
              {nearby.peers.length} {nearby.peers.length === 1 ? "PEER" : "PEERS"} DISCOVERED
            </p>
            <p className="m-0 mt-1 text-[9px] text-muted">{nearby.notice}</p>
          </div>

          <div className="absolute inset-x-0 bottom-24 top-14 grid place-items-center">
            <RadarStage active={files.length > 0} scanning={nearby.mode !== "connecting"}>
              <div className="absolute left-1/2 top-1/2 z-10 -translate-x-1/2 -translate-y-1/2 text-center">
                <div className="relative mx-auto grid h-16 w-16 place-items-center rounded-2xl border border-hairline-strong bg-elevated text-primary shadow-[var(--specular)]">
                  <DeviceGlyph kind={nearby.self?.device} size={23} />
                  <span
                    className="absolute -bottom-1 -right-1 h-3 w-3 rounded-full border-2 border-canvas"
                    style={{ background: "var(--success)" }}
                  />
                </div>
                <div className="mt-3 flex items-center gap-1.5">
                  <input
                    value={nearby.self?.name || ""}
                    onChange={(event) => nearby.updateName(event.target.value)}
                    className="w-[140px] bg-transparent text-center text-[11px] font-medium outline-none"
                    aria-label="Your device alias"
                  />
                  <Pencil size={10} className="text-muted" />
                </div>
                <p className="eyebrow mt-1">THIS DEVICE</p>
              </div>
              <AnimatePresence>
                {nearby.peers.map((peer, index) => (
                  <DeviceNode
                    key={peer.id}
                    name={peer.name}
                    device={peer.device}
                    route={peer.route}
                    connected={peer.connected}
                    progress={nearby.peerProgress[peer.id]}
                    index={index}
                    style={POSITIONS[index % POSITIONS.length]}
                    onSelect={() => target(peer.id)}
                    onFiles={(incoming) => nearby.sendTo(peer, { files: incoming })}
                  />
                ))}
              </AnimatePresence>
            </RadarStage>
          </div>

          {!nearby.peers.length && (
            <div className="pointer-events-none absolute inset-x-0 bottom-[114px] text-center">
              <p className="m-0 text-[11px] text-secondary">
                {isPairRoom
                  ? `Waiting in room ${pairCode.slice(0, 3)} ${pairCode.slice(3)}`
                  : "Listening for nearby devices"}
              </p>
              <p className="mx-auto mt-1 max-w-sm text-[9px] leading-4 text-muted">
                Open BlinkDrop on another device on the same Wi-Fi, or tap Pair with Code / QR to
                connect across networks.
              </p>
            </div>
          )}

          <div className="absolute inset-x-3 bottom-3 flex flex-col gap-2 rounded-xl border border-hairline bg-surface/90 p-2 backdrop-blur-md md:flex-row md:items-center">
            <button onClick={() => setPairOpen(true)} className="btn-primary flex-1 text-[11px]">
              <QrCode size={14} />
              Pair with 6-Digit Code / QR
            </button>
            <button onClick={() => setTextOpen(true)} className="btn-secondary flex-1 text-[11px]">
              <MessageSquareText size={14} />
              Send Text / Clipboard
            </button>
            <div className="flex min-h-10 items-center justify-between gap-3 rounded-lg border border-hairline px-3 md:justify-center">
              <span className="text-[10px] text-secondary">Trusted devices</span>
              <Switch
                checked={nearby.trustedOnly}
                onChange={nearby.changeTrusted}
                label="Auto-accept from paired devices"
              />
            </div>
          </div>
        </div>
      </section>

      <div className="mt-3 grid gap-3 md:grid-cols-[1fr_320px]">
        <section className="rounded-2xl border border-hairline bg-surface p-3">
          <div className="flex items-center justify-between">
            <div>
              <p className="eyebrow">STAGED FOR NEARBY</p>
              <p className="numeric m-0 mt-1 text-[10px] text-secondary">
                {files.length} files · {formatBytes(total)} · no cloud cap
              </p>
            </div>
            <div className="flex gap-1">
              <input
                ref={fileInput}
                type="file"
                multiple
                className="hidden"
                onChange={(event) => {
                  const incoming = Array.from(event.target.files || []);
                  setFiles((current) => [...current, ...incoming]);
                  if (pendingPeer) {
                    const peer = nearby.peers.find((item) => item.id === pendingPeer);
                    if (peer) nearby.sendTo(peer, { files: incoming });
                    setPendingPeer(null);
                    setFiles([]);
                  }
                  event.target.value = "";
                }}
              />
              <input
                ref={folderInput}
                type="file"
                multiple
                className="hidden"
                onChange={(event) => {
                  setFiles((current) => [...current, ...Array.from(event.target.files || [])]);
                  event.target.value = "";
                }}
              />
              <button
                onClick={() => fileInput.current?.click()}
                className="icon-btn"
                aria-label="Add files"
              >
                <FilePlus2 size={15} />
              </button>
              <button
                onClick={() => folderInput.current?.click()}
                className="icon-btn"
                aria-label="Add folder"
              >
                <FolderUp size={15} />
              </button>
              {files.length > 0 && (
                <button
                  onClick={() => setFiles([])}
                  className="icon-btn"
                  aria-label="Clear staged files"
                >
                  <Trash2 size={15} />
                </button>
              )}
            </div>
          </div>

          {files.length ? (
            <div className="mt-3 max-h-36 space-y-1 overflow-auto">
              {files.map((file, index) => (
                <div
                  key={`${file.name}-${index}`}
                  className="flex items-center gap-2 rounded-lg border border-hairline bg-canvas px-3 py-2"
                >
                  <File size={13} className="text-muted" />
                  <span className="min-w-0 flex-1 truncate text-[10px]">
                    {(file as File & { webkitRelativePath?: string }).webkitRelativePath ||
                      file.name}
                  </span>
                  <span className="numeric text-[9px] text-muted">{formatBytes(file.size)}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="mb-0 mt-3 rounded-lg border border-dashed border-hairline p-4 text-center text-[10px] text-muted">
              Stage files, then tap a discovered device. Dropping directly onto a device sends
              immediately after acceptance.
            </p>
          )}
        </section>

        <section className="rounded-2xl border border-hairline bg-surface p-4">
          <p className="eyebrow">TRANSPORT TRUTH</p>
          <div className="mt-3 space-y-2 text-[10px] text-secondary">
            <p className="m-0 flex items-center gap-2">
              <ShieldCheck size={12} style={{ color: "var(--success)" }} />
              DTLS encrypted peer channel
            </p>
            <p className="m-0 flex items-center gap-2">
              <Radio size={12} />
              64 KiB chunks + backpressure
            </p>
            <p className="m-0 flex items-center gap-2">
              <Check size={12} />
              File ACK + three-attempt recovery
            </p>
          </div>
          <p className="mb-0 mt-3 text-[9px] leading-4 text-muted">
            LAN / STUN / TURN labels appear only after the selected ICE candidate pair is read from
            getStats().
          </p>
        </section>
      </div>

      {nearby.received.length > 0 && (
        <section className="mt-8">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="m-0 text-sm font-medium">Received nearby</h2>
            <span className="numeric text-[10px] text-muted">{nearby.received.length} ITEMS</span>
          </div>
          <div className="grid gap-2 md:grid-cols-2">
            {nearby.received.map((item) => (
              <article
                key={item.id}
                className="flex items-center gap-3 rounded-xl border border-hairline bg-surface p-3"
              >
                <span className="grid h-9 w-9 place-items-center rounded-lg bg-elevated text-secondary">
                  {item.text ? <MessageSquareText size={16} /> : <ArrowDownToLine size={16} />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="m-0 truncate text-[11px] font-medium">{item.name}</p>
                  <p className="numeric m-0 mt-1 text-[9px] text-muted">
                    {formatBytes(item.size)} · from {item.from}
                  </p>
                  {item.text && (
                    <p className="mb-0 mt-2 line-clamp-2 whitespace-pre-wrap text-[10px] text-secondary">
                      {item.text}
                    </p>
                  )}
                </div>
                {item.url ? (
                  <a
                    href={item.url}
                    download={item.file?.name || item.name}
                    className="btn-secondary min-h-8 px-3 text-[10px]"
                  >
                    Save
                  </a>
                ) : item.text ? (
                  <button
                    onClick={() => void navigator.clipboard.writeText(item.text || "")}
                    className="icon-btn"
                    aria-label="Copy received text"
                  >
                    <Copy size={14} />
                  </button>
                ) : null}
              </article>
            ))}
          </div>
        </section>
      )}

      <PairModal
        open={pairOpen}
        onClose={() => setPairOpen(false)}
        room={nearby.room}
        onJoin={nearby.joinCode}
        onCreatePair={nearby.createPairRoom}
        onLeavePair={nearby.leavePairRoom}
      />
      <TextModal
        open={textOpen}
        onClose={() => setTextOpen(false)}
        text={text}
        setText={setText}
        peers={nearby.peers}
        onSend={sendText}
        onOpenPair={() => {
          setTextOpen(false);
          setPairOpen(true);
        }}
      />
      <TransferSessionModal session={nearby.session} onDismiss={nearby.dismissSession} />
    </div>
  );
}

function TextModal({
  open,
  onClose,
  text,
  setText,
  peers,
  onSend,
  onOpenPair,
}: {
  open: boolean;
  onClose: () => void;
  text: string;
  setText: (text: string) => void;
  peers: { id: string; name: string }[];
  onSend: (id: string) => void;
  onOpenPair: () => void;
}) {
  const [selectedId, setSelectedId] = useState("");
  const target = peers.some((peer) => peer.id === selectedId) ? selectedId : (peers[0]?.id ?? "");

  return (
    <AnimatePresence>
      {open && (
        <ModalFrame title="Send text / clipboard" onClose={onClose}>
          <textarea
            value={text}
            onChange={(event) => setText(event.target.value)}
            className="input-well min-h-36 resize-y font-mono leading-6"
            placeholder="Paste a link, token, or message…"
            autoFocus
          />
          <p className="mt-2 text-[10px] text-muted">
            Text travels inside the same DTLS-encrypted DataChannel. It is not stored in the vault.
          </p>
          <div className="mt-4 space-y-2">
            {peers.map((peer) => (
              <button
                key={peer.id}
                type="button"
                onClick={() => setSelectedId(peer.id)}
                className={`flex w-full items-center gap-3 rounded-lg border p-3 text-left transition-colors ${
                  target === peer.id ? "border-hairline-strong bg-hover" : "border-hairline"
                }`}
              >
                <Laptop size={15} />
                <span className="flex-1 text-[11px]">{peer.name}</span>
                {target === peer.id && <Check size={13} style={{ color: "var(--success)" }} />}
              </button>
            ))}
            {!peers.length && (
              <div className="rounded-lg border border-dashed border-hairline p-4 text-center">
                <p className="m-0 text-[10.5px] text-muted">
                  No peers discovered yet. Pair another device first.
                </p>
                <button
                  type="button"
                  onClick={onOpenPair}
                  className="btn-secondary mt-3 min-h-8 px-3 text-[11px]"
                >
                  <QrCode size={13} />
                  Pair with 6-Digit Code / QR
                </button>
              </div>
            )}
          </div>
          <button
            type="button"
            disabled={!target || !text.trim()}
            onClick={() => onSend(target)}
            className="btn-primary mt-4 w-full"
          >
            <Send size={14} />
            Request encrypted text send
          </button>
        </ModalFrame>
      )}
    </AnimatePresence>
  );
}
