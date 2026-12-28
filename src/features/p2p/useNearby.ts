"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useApp } from "@/components/providers";
import {
  createSignalingAdapter,
  type Peer,
  type Signal,
  type SignalingAdapter,
} from "./signaling";
import { generatePickupCode, generateShortId } from "@/lib/url-security";
import { formatBytes, formatDuration } from "@/lib/share";

export type OutgoingPayload = { files: File[]; text?: string };
export type ReceivedItem = {
  id: string;
  name: string;
  size: number;
  type: string;
  url?: string;
  text?: string;
  file?: File;
  from: string;
};

export type ActiveTransferSession = {
  id: string;
  direction: "send" | "receive";
  peerId: string;
  peerName: string;
  peerRoute?: "LAN" | "STUN" | "TURN";
  status: "waiting" | "connecting" | "transferring" | "complete" | "declined" | "error";
  fileName: string;
  fileCount: number;
  totalBytes: number;
  transferredBytes: number;
  speedBps: number;
  etaSeconds?: number;
  startedAt: number;
  deadlineAt?: number;
  elapsedSeconds?: number;
  error?: string;
  isText?: boolean;
  receivedItems?: ReceivedItem[];
};

type TransferRequest = {
  requestId: string;
  from: string;
  name: string;
  files: { name: string; size: number; type: string }[];
  text?: string;
};

type PendingOutgoing = TransferRequest & { to: string; payload: OutgoingPayload };

type ReceiveState = {
  requestId: string;
  total: number;
  received: number;
  lastSampleBytes: number;
  lastSampleAt: number;
  startedAt: number;
  items: ReceivedItem[];
  completed: Set<number>;
  current?: {
    name: string;
    type: string;
    size: number;
    parts: BlobPart[];
    received: number;
    writable?: FileSystemWritableFileStream;
    handle?: FileSystemFileHandle;
    opfsReady?: Promise<void>;
    writeQueue?: Promise<void>;
    useOpfs?: boolean;
    discard?: boolean;
  };
};

const CHUNK = 64 * 1024;
const ACCEPT_TIMEOUT_MS = 60_000;
const CONNECT_TIMEOUT_MS = 20_000;
const DEFAULT_STUN: RTCIceServer[] = [
  { urls: ["stun:stun.l.google.com:19302", "stun:stun.cloudflare.com:3478"] },
];

export function useNearby() {
  const [self, setSelf] = useState<Peer | null>(null);
  const [room, setRoom] = useState("");
  const [lanRoom, setLanRoom] = useState("");
  const [peers, setPeers] = useState<Peer[]>([]);
  const [mode, setMode] = useState<"supabase" | "broadcast" | "connecting">("connecting");
  const [signalError, setSignalError] = useState("");
  const [received, setReceived] = useState<ReceivedItem[]>([]);
  const [peerProgress, setPeerProgress] = useState<Record<string, number>>({});
  const [notice, setNotice] = useState("");
  const [trustedOnly, setTrustedOnly] = useState(false);
  const [session, setSession] = useState<ActiveTransferSession | null>(null);

  const adapter = useRef<SignalingAdapter | null>(null);
  const selfRef = useRef<Peer | null>(null);
  const peersRef = useRef<Peer[]>([]);
  const connections = useRef(new Map<string, RTCPeerConnection>());
  const channels = useRef(new Map<string, RTCDataChannel>());
  const pendingIce = useRef(new Map<string, RTCIceCandidateInit[]>());
  const iceServers = useRef<RTCIceServer[]>(DEFAULT_STUN);
  const outgoing = useRef(new Map<string, PendingOutgoing>());
  const incoming = useRef(new Map<string, TransferRequest>());
  const receiveStates = useRef(new Map<string, ReceiveState>());
  const ackWaiters = useRef(new Map<string, () => void>());
  const acceptTimers = useRef(new Map<string, number>());
  const signalHandler = useRef<(from: string, signal: Signal) => void>(() => undefined);
  const trustedRef = useRef(false);

  useEffect(() => {
    trustedRef.current = trustedOnly;
  }, [trustedOnly]);

  useEffect(() => {
    peersRef.current = peers;
  }, [peers]);

  useEffect(() => {
    selfRef.current = self;
  }, [self]);

  // Warn users before accidentally closing or refreshing mid-transfer.
  useEffect(() => {
    if (!session || (session.status !== "connecting" && session.status !== "transferring")) {
      return;
    }
    const handleUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", handleUnload);
    return () => window.removeEventListener("beforeunload", handleUnload);
  }, [session]);

  const { toast, upsertTransfer } = useApp();

  useEffect(() => {
    const timer = window.setTimeout(() => {
      let id = localStorage.getItem("blinkdrop:device:id");
      if (!id) {
        id = generateShortId(16);
        localStorage.setItem("blinkdrop:device:id", id);
      }
      const deviceType = /Android|iPhone/i.test(navigator.userAgent)
        ? "phone"
        : /iPad|Tablet/i.test(navigator.userAgent)
          ? "tablet"
          : "laptop";
      const fallbackName = `${["Silver", "Obsidian", "Quiet", "Paper", "Mono"][Math.floor(Math.random() * 5)]} ${
        /iPhone/i.test(navigator.userAgent)
          ? "iPhone"
          : /Android/i.test(navigator.userAgent)
            ? "Android"
            : /Mac/i.test(navigator.userAgent)
              ? "MacBook"
              : "Laptop"
      }`;
      const name = localStorage.getItem("blinkdrop:device:name") || fallbackName;
      const initialSelf: Peer = { id, name, device: deviceType };
      selfRef.current = initialSelf;
      setSelf(initialSelf);
      setTrustedOnly(localStorage.getItem("blinkdrop:trusted:auto") === "true");

      const queryRoom = new URLSearchParams(location.search).get("room");
      if (queryRoom && /^\d{6}$/.test(queryRoom)) {
        setRoom(`room_${queryRoom}`);
      }

      void fetch("/api/network-room")
        .then((response) => response.json())
        .then((data: { room?: string }) => {
          if (data.room) {
            setLanRoom(data.room);
            if (!queryRoom || !/^\d{6}$/.test(queryRoom)) {
              setRoom(data.room);
            }
          }
        })
        .catch(() => {
          if (!queryRoom || !/^\d{6}$/.test(queryRoom)) {
            setNotice("Network-room lookup failed. Pair with a six-digit code instead.");
          }
        });

      void fetch("/api/ice")
        .then((response) => response.json())
        .then((data: { iceServers?: RTCIceServer[]; notice?: string }) => {
          if (data.iceServers?.length) iceServers.current = data.iceServers;
          if (data.notice) setNotice(data.notice);
        })
        .catch(() => setNotice("ICE configuration unavailable. Direct connections may fail."));
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const selfId = self?.id ?? "";

  useEffect(() => {
    if (!selfId || !room || !selfRef.current) return;
    let disposed = false;
    const peerConnections = connections.current;
    const peerChannels = channels.current;
    const iceQueue = pendingIce.current;
    const timers = acceptTimers.current;
    setSignalError("");
    setMode("connecting");
    setPeers([]);

    void createSignalingAdapter(
      room,
      selfRef.current,
      (next) => {
        if (disposed) return;
        setPeers((current) =>
          next.map((peer) => {
            const prev = current.find((item) => item.id === peer.id);
            return { ...peer, route: prev?.route, connected: prev?.connected };
          }),
        );
      },
      (from, signal) => signalHandler.current(from, signal),
      (status, message) => {
        if (disposed) return;
        if (status === "error") {
          setSignalError(message || "Realtime signaling error.");
        } else if (status === "connected") {
          setSignalError("");
        }
      },
    )
      .then((created) => {
        if (disposed) {
          created.leave();
          return;
        }
        adapter.current = created;
        setMode(created.mode);
      })
      .catch(() => {
        if (!disposed) {
          setSignalError("Signaling could not start. Check your connection and retry.");
        }
      });

    return () => {
      disposed = true;
      adapter.current?.leave();
      adapter.current = null;
      timers.forEach((id) => window.clearTimeout(id));
      timers.clear();
      peerConnections.forEach((connection) => connection.close());
      peerConnections.clear();
      peerChannels.clear();
      iceQueue.clear();
    };
  }, [selfId, room]);

  const flushPendingIce = useCallback(async (peerId: string, pc: RTCPeerConnection) => {
    const queued = pendingIce.current.get(peerId);
    if (!queued?.length) return;
    pendingIce.current.delete(peerId);
    for (const candidate of queued) {
      await pc.addIceCandidate(candidate).catch(() => undefined);
    }
  }, []);

  const updatePeerRoute = useCallback(async (id: string) => {
    const pc = connections.current.get(id);
    if (!pc) return;
    try {
      const stats = await pc.getStats();
      let pairId = "";
      let pair: RTCStats | undefined;
      const candidates = new Map<string, RTCStats>();
      stats.forEach((report) => {
        if (report.type === "candidate") candidates.set(report.id, report);
        if (report.type === "transport" && "selectedCandidatePairId" in report) {
          pairId = String(report.selectedCandidatePairId || "");
        }
        if (
          report.type === "candidate-pair" &&
          "nominated" in report &&
          report.nominated &&
          "state" in report &&
          report.state === "succeeded"
        ) {
          pair = report;
        }
      });
      if (!pair && pairId) pair = stats.get(pairId);
      if (!pair) {
        pair = Array.from(stats.values()).find(
          (report) =>
            report.type === "candidate-pair" && "state" in report && report.state === "succeeded",
        );
      }
      const local =
        pair && "localCandidateId" in pair
          ? candidates.get(String(pair.localCandidateId)) || stats.get(String(pair.localCandidateId))
          : undefined;
      const remote =
        pair && "remoteCandidateId" in pair
          ? candidates.get(String(pair.remoteCandidateId)) ||
            stats.get(String(pair.remoteCandidateId))
          : undefined;
      const types = [local, remote].map((candidate) =>
        candidate && "candidateType" in candidate ? String(candidate.candidateType) : "",
      );
      const route: Peer["route"] = types.includes("relay")
        ? "TURN"
        : types.includes("host")
          ? "LAN"
          : "STUN";
      setPeers((current) =>
        current.map((peer) => (peer.id === id ? { ...peer, route, connected: true } : peer)),
      );
      setSession((current) =>
        current && current.peerId === id ? { ...current, peerRoute: route } : current,
      );
    } catch {
      /* Stats are optional; never invent a route label. */
    }
  }, []);

  const sendSignal = useCallback((to: string, signal: Signal) => {
    adapter.current?.send(to, signal);
  }, []);

  const waitForLow = (channel: RTCDataChannel) =>
    new Promise<void>((resolve, reject) => {
      if (channel.bufferedAmount <= 1024 * 1024) {
        resolve();
        return;
      }
      const cleanup = () => {
        window.clearTimeout(timer);
        channel.removeEventListener("bufferedamountlow", low);
      };
      const low = () => {
        cleanup();
        resolve();
      };
      const timer = window.setTimeout(() => {
        cleanup();
        reject(new Error("DataChannel backpressure timed out."));
      }, 8000);
      channel.addEventListener("bufferedamountlow", low);
    });

  const setupChannel = useCallback(
    (peerId: string, channel: RTCDataChannel) => {
      channel.binaryType = "arraybuffer";
      channel.bufferedAmountLowThreshold = 256 * 1024;
      channels.current.set(peerId, channel);

      channel.onopen = () => {
        setPeers((current) =>
          current.map((peer) => (peer.id === peerId ? { ...peer, connected: true } : peer)),
        );
        void updatePeerRoute(peerId);
      };

      channel.onclose = () => {
        setPeers((current) =>
          current.map((peer) => (peer.id === peerId ? { ...peer, connected: false } : peer)),
        );
      };

      channel.onmessage = (event) => {
        if (typeof event.data !== "string") {
          const state = receiveStates.current.get(peerId);
          const current = state?.current;
          if (!state || !current || !(event.data instanceof ArrayBuffer) || current.discard) {
            return;
          }
          current.received += event.data.byteLength;
          state.received += event.data.byteLength;
          if (current.useOpfs && current.writable) {
            const writable = current.writable;
            current.writeQueue = (current.writeQueue || Promise.resolve()).then(() =>
              writable.write(event.data),
            );
          } else {
            current.parts.push(event.data);
          }

          const now = performance.now();
          const shouldSample =
            state.received - state.lastSampleBytes >= CHUNK * 4 ||
            now - state.lastSampleAt >= 200 ||
            state.received >= state.total;

          if (shouldSample) {
            const dt = Math.max(0.05, (now - state.lastSampleAt) / 1000);
            const speed = (state.received - state.lastSampleBytes) / dt;
            const eta = speed > 0 ? Math.max(0, (state.total - state.received) / speed) : undefined;
            state.lastSampleBytes = state.received;
            state.lastSampleAt = now;

            setPeerProgress((value) => ({
              ...value,
              [peerId]: state.total ? state.received / state.total : 0,
            }));
            setSession((prev) =>
              prev && prev.id === state.requestId
                ? {
                    ...prev,
                    status: "transferring",
                    fileName: current.name,
                    totalBytes: state.total,
                    transferredBytes: state.received,
                    speedBps: speed,
                    etaSeconds: eta,
                  }
                : prev,
            );
            upsertTransfer({
              id: state.requestId,
              name: current.name,
              size: state.total,
              kind: "p2p-receive",
              status: "active",
              progress: state.total ? state.received / state.total : 0,
              speed,
              eta,
              createdAt: state.startedAt,
              detail: "Receiving measured WebRTC chunks",
            });
          }
          return;
        }

        let message: Signal;
        try {
          message = JSON.parse(event.data) as Signal;
        } catch {
          return;
        }

        if (message.type === "manifest") {
          const startedAt = Date.now();
          const requestId = String(message.requestId);
          const total = Number(message.total) || 0;
          const fileCount = Number(message.count) || 0;
          const senderName =
            peersRef.current.find((peer) => peer.id === peerId)?.name || "Nearby peer";
          receiveStates.current.set(peerId, {
            requestId,
            total,
            received: 0,
            lastSampleBytes: 0,
            lastSampleAt: performance.now(),
            startedAt,
            items: [],
            completed: new Set<number>(),
          });
          setSession((prev) => ({
            id: requestId,
            direction: "receive",
            peerId,
            peerName: prev?.peerId === peerId ? prev.peerName : senderName,
            peerRoute: prev?.peerId === peerId ? prev.peerRoute : undefined,
            status: "transferring",
            fileName: prev?.id === requestId ? prev.fileName : "Incoming transfer",
            fileCount: fileCount || prev?.fileCount || 1,
            totalBytes: total,
            transferredBytes: 0,
            speedBps: 0,
            startedAt,
            isText: fileCount === 0,
          }));
          if (total > 500 * 1024 * 1024) {
            toast({
              title: "Large incoming batch",
              description:
                "This device will use OPFS for files over 100 MB when supported. Otherwise available RAM limits Blob assembly.",
              persistent: false,
            });
          }
        }

        if (message.type === "file-start") {
          const state = receiveStates.current.get(peerId);
          if (!state) return;
          const fileIndex = Number(message.fileIndex);
          const duplicate = state.completed.has(fileIndex);
          if (state.current && Number(message.attempt) > 1 && !duplicate) {
            state.received = Math.max(0, state.received - state.current.received);
          }
          const current: NonNullable<ReceiveState["current"]> = {
            name: String(message.name),
            type: String(message.mime || "application/octet-stream"),
            size: Number(message.size),
            parts: [],
            received: 0,
            discard: duplicate,
          };
          state.current = current;
          setSession((prev) =>
            prev && prev.id === state.requestId
              ? { ...prev, fileName: current.name, status: "transferring" }
              : prev,
          );
          if (!duplicate && current.size > 100 * 1024 * 1024 && navigator.storage?.getDirectory) {
            current.useOpfs = true;
            current.opfsReady = (async () => {
              try {
                const root = await navigator.storage.getDirectory();
                const directory = await root.getDirectoryHandle("blinkdrop-p2p", { create: true });
                const handle = await directory.getFileHandle(
                  `${generateShortId(8)}-${current.name.replace(/[^A-Za-z0-9_.-]/g, "_")}`,
                  { create: true },
                );
                const writable = await handle.createWritable();
                for (const part of current.parts) await writable.write(part);
                current.parts = [];
                current.handle = handle;
                current.writable = writable;
              } catch {
                current.useOpfs = false;
                current.handle = undefined;
                current.writable = undefined;
                toast({
                  title: "OPFS unavailable",
                  description: "Falling back to in-memory Blob assembly for this file.",
                });
              }
            })();
          }
        }

        if (message.type === "file-end") {
          const state = receiveStates.current.get(peerId);
          const current = state?.current;
          if (!state || !current) return;
          void (async () => {
            if (current.discard) {
              channel.send(
                JSON.stringify({
                  type: "file-ack",
                  requestId: state.requestId,
                  fileIndex: Number(message.fileIndex),
                }),
              );
              state.current = undefined;
              return;
            }
            await current.opfsReady;
            await current.writeQueue;
            if (current.writable) {
              await current.writable.close();
              current.writable = undefined;
            }
            const file = current.handle
              ? await current.handle.getFile()
              : new File(current.parts, current.name, { type: current.type });
            const url = URL.createObjectURL(file);
            const senderName =
              peersRef.current.find((peer) => peer.id === peerId)?.name || "Nearby peer";
            const item: ReceivedItem = {
              id: generateShortId(10),
              name: current.name,
              size: current.size,
              type: current.type,
              url,
              file,
              from: senderName,
            };
            state.items.push(item);
            setReceived((items) => [item, ...items]);
            state.completed.add(Number(message.fileIndex));
            channel.send(
              JSON.stringify({
                type: "file-ack",
                requestId: state.requestId,
                fileIndex: Number(message.fileIndex),
              }),
            );
            state.current = undefined;
          })().catch(() => {
            setSession((prev) =>
              prev && prev.id === state.requestId
                ? { ...prev, status: "error", error: "Could not finalize received file." }
                : prev,
            );
            toast({ title: "Could not finalize received file", tone: "error" });
          });
        }

        if (message.type === "file-ack") {
          const key = `${message.requestId}:${message.fileIndex}`;
          ackWaiters.current.get(key)?.();
          ackWaiters.current.delete(key);
        }

        if (message.type === "text") {
          const text = String(message.text || "");
          const senderName =
            peersRef.current.find((peer) => peer.id === peerId)?.name || "Nearby peer";
          const byteSize = new TextEncoder().encode(text).byteLength;
          const reqId = String(message.requestId || generateShortId(10));
          const item: ReceivedItem = {
            id: generateShortId(10),
            name: "Text snippet",
            size: byteSize,
            type: "text/plain",
            text,
            from: senderName,
          };
          const state = receiveStates.current.get(peerId);
          if (state) state.items.push(item);
          setReceived((items) => [item, ...items]);
          upsertTransfer({
            id: reqId,
            name: "Clipboard / text snippet",
            size: byteSize,
            kind: "p2p-receive",
            status: "complete",
            progress: 1,
            createdAt: Date.now(),
            detail: `From ${senderName} · ${formatBytes(byteSize)}`,
          });
          setSession((prev) => ({
            id: reqId,
            direction: "receive",
            peerId,
            peerName: senderName,
            peerRoute: prev?.peerId === peerId ? prev.peerRoute : undefined,
            status: "complete",
            fileName: "Clipboard / text snippet",
            fileCount: 1,
            totalBytes: byteSize,
            transferredBytes: byteSize,
            speedBps: 0,
            startedAt: prev?.id === reqId ? prev.startedAt : Date.now(),
            elapsedSeconds: prev?.id === reqId ? Math.max(1, Math.round((Date.now() - prev.startedAt) / 1000)) : 1,
            isText: true,
            receivedItems: [item],
          }));
          toast({
            title: `Text received from ${senderName}`,
            description: text.length > 80 ? `${text.slice(0, 80)}…` : text,
            tone: "success",
            persistent: true,
            actions: [
              {
                label: "Copy",
                onClick: () => {
                  void navigator.clipboard.writeText(text).catch(() => undefined);
                },
              },
            ],
          });
        }

        if (message.type === "done") {
          const state = receiveStates.current.get(peerId);
          if (state && (state.total > 0 || state.received > 0)) {
            const elapsed = Math.max(1, Math.round((Date.now() - state.startedAt) / 1000));
            upsertTransfer({
              id: state.requestId,
              name: "Nearby received batch",
              size: state.total,
              kind: "p2p-receive",
              status: "complete",
              progress: 1,
              createdAt: state.startedAt,
              detail: `${formatBytes(state.received)} · original quality preserved`,
            });
            setPeerProgress((value) => ({ ...value, [peerId]: 1 }));
            setSession((prev) =>
              prev && prev.id === state.requestId
                ? {
                    ...prev,
                    status: "complete",
                    totalBytes: state.total || state.received,
                    transferredBytes: state.received,
                    elapsedSeconds: elapsed,
                    receivedItems: [...state.items],
                  }
                : prev,
            );
            toast({
              title: "Nearby delivery complete",
              description: `${formatBytes(state.received)} · Original quality preserved`,
              tone: "success",
            });
          } else {
            setPeerProgress((value) => ({ ...value, [peerId]: 1 }));
          }
        }
      };
    },
    [toast, updatePeerRoute, upsertTransfer],
  );

  const getConnection = useCallback(
    async (peerId: string, initiator: boolean, forceNew = false) => {
      const existing = connections.current.get(peerId);
      if (
        existing &&
        !forceNew &&
        existing.connectionState !== "failed" &&
        existing.connectionState !== "closed"
      ) {
        return existing;
      }
      if (existing) {
        existing.close();
        connections.current.delete(peerId);
        channels.current.delete(peerId);
      }

      const pc = new RTCPeerConnection({
        iceServers: iceServers.current.length ? iceServers.current : DEFAULT_STUN,
      });
      connections.current.set(peerId, pc);

      pc.onicecandidate = (event) => {
        if (event.candidate) {
          sendSignal(peerId, { type: "ice", candidate: event.candidate.toJSON() });
        }
      };

      pc.onconnectionstatechange = () => {
        if (["connected", "completed"].includes(pc.connectionState)) {
          void updatePeerRoute(peerId);
        }
        if (["failed", "closed", "disconnected"].includes(pc.connectionState)) {
          setPeers((current) =>
            current.map((peer) => (peer.id === peerId ? { ...peer, connected: false } : peer)),
          );
        }
      };

      pc.ondatachannel = (event) => setupChannel(peerId, event.channel);
      if (initiator) {
        setupChannel(peerId, pc.createDataChannel("blinkdrop", { ordered: true }));
      }
      return pc;
    },
    [sendSignal, setupChannel, updatePeerRoute],
  );

  const transmit = useCallback(
    async (pending: PendingOutgoing) => {
      const channel = channels.current.get(pending.to);
      if (!channel || channel.readyState !== "open") {
        throw new Error("The encrypted DataChannel is not open.");
      }

      const { files, text } = pending.payload;
      const total = files.reduce((sum, file) => sum + file.size, 0);
      const isTextOnly = files.length === 0 && Boolean(text);
      const textBytes = text ? new TextEncoder().encode(text).byteLength : 0;
      const started = performance.now();
      const startedWall = Date.now();
      let sent = 0;
      let lastSent = 0;
      let lastAt = started;

      setSession((prev) =>
        prev && prev.id === pending.requestId
          ? {
              ...prev,
              status: "transferring",
              totalBytes: isTextOnly ? textBytes : total,
              transferredBytes: 0,
              deadlineAt: undefined,
            }
          : prev,
      );

      channel.send(
        JSON.stringify({ type: "manifest", requestId: pending.requestId, total, count: files.length }),
      );

      const report = (name: string) => {
        const now = performance.now();
        const speed = (sent - lastSent) / Math.max(0.05, (now - lastAt) / 1000);
        const eta = speed > 0 ? Math.max(0, (total - sent) / speed) : undefined;
        lastSent = sent;
        lastAt = now;
        setPeerProgress((value) => ({ ...value, [pending.to]: total ? sent / total : 1 }));
        setSession((prev) =>
          prev && prev.id === pending.requestId
            ? {
                ...prev,
                status: "transferring",
                fileName: name,
                transferredBytes: sent,
                speedBps: speed,
                etaSeconds: eta,
              }
            : prev,
        );
        upsertTransfer({
          id: pending.requestId,
          name,
          size: total,
          kind: "p2p-send",
          status: "active",
          progress: total ? sent / total : 0.5,
          speed,
          eta,
          createdAt: startedWall,
          detail: "WebRTC DataChannel · measured throughput",
        });
      };

      for (let index = 0; index < files.length; index += 1) {
        const file = files[index];
        if (!file) continue;
        let completed = false;
        let attempt = 0;
        while (!completed && attempt < 3) {
          attempt += 1;
          const beforeFile = sent;
          channel.send(
            JSON.stringify({
              type: "file-start",
              requestId: pending.requestId,
              fileIndex: index,
              name: (file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name,
              size: file.size,
              mime: file.type,
              attempt,
            }),
          );
          try {
            for (let offset = 0; offset < file.size; offset += CHUNK) {
              await waitForLow(channel);
              const chunk = await file.slice(offset, Math.min(offset + CHUNK, file.size)).arrayBuffer();
              channel.send(chunk);
              sent += chunk.byteLength;
              if (sent - lastSent >= CHUNK * 4 || sent >= total) report(file.name);
            }
            const ackKey = `${pending.requestId}:${index}`;
            const acknowledged = new Promise<void>((resolve) => ackWaiters.current.set(ackKey, resolve));
            channel.send(
              JSON.stringify({ type: "file-end", requestId: pending.requestId, fileIndex: index }),
            );
            await Promise.race([
              acknowledged,
              new Promise((_, reject) =>
                window.setTimeout(() => reject(new Error("File acknowledgement timed out.")), 12000),
              ),
            ]);
            completed = true;
          } catch {
            sent = beforeFile;
            ackWaiters.current.delete(`${pending.requestId}:${index}`);
            if (attempt >= 3) {
              throw new Error(`Could not deliver ${file.name} after three attempts.`);
            }
          }
        }
      }

      if (text) channel.send(JSON.stringify({ type: "text", requestId: pending.requestId, text }));
      channel.send(JSON.stringify({ type: "done", requestId: pending.requestId }));
      const elapsed = Math.max(0.1, (performance.now() - started) / 1000);
      const summarySize = total || textBytes;
      const detail = isTextOnly
        ? `Text snippet · ${formatBytes(textBytes)} in ${formatDuration(elapsed)}`
        : `${formatBytes(total)} in ${formatDuration(elapsed)} · Original quality preserved`;
      upsertTransfer({
        id: pending.requestId,
        name: files[0]?.name || "Text snippet",
        size: summarySize,
        kind: "p2p-send",
        status: "complete",
        progress: 1,
        createdAt: startedWall,
        detail,
      });
      setSession((prev) =>
        prev && prev.id === pending.requestId
          ? {
              ...prev,
              status: "complete",
              totalBytes: summarySize,
              transferredBytes: summarySize,
              elapsedSeconds: Math.max(1, Math.round(elapsed)),
            }
          : prev,
      );
      toast({
        title: isTextOnly ? "Text delivered nearby" : "Delivered nearby",
        description: detail,
        tone: "success",
      });
      setPeerProgress((value) => ({ ...value, [pending.to]: 1 }));
    },
    [toast, upsertTransfer],
  );

  const beginSender = useCallback(
    async (pending: PendingOutgoing) => {
      setSession((prev) =>
        prev && prev.id === pending.requestId
          ? {
              ...prev,
              status: "connecting",
              deadlineAt: Date.now() + CONNECT_TIMEOUT_MS,
            }
          : prev,
      );
      try {
        const existingChannel = channels.current.get(pending.to);
        if (!existingChannel || existingChannel.readyState !== "open") {
          const pc = await getConnection(pending.to, true, true);
          const offer = await pc.createOffer();
          await pc.setLocalDescription(offer);
          sendSignal(pending.to, {
            type: "offer",
            requestId: pending.requestId,
            sdp: pc.localDescription?.toJSON(),
          });

          await new Promise<void>((resolve, reject) => {
            const started = Date.now();
            const timer = window.setInterval(() => {
              const ch = channels.current.get(pending.to);
              const conn = connections.current.get(pending.to);
              if (ch?.readyState === "open") {
                window.clearInterval(timer);
                resolve();
              } else if (conn?.connectionState === "failed") {
                window.clearInterval(timer);
                reject(
                  new Error(
                    "Direct WebRTC connection failed. Strict NATs may require a TURN relay.",
                  ),
                );
              } else if (Date.now() - started > CONNECT_TIMEOUT_MS) {
                window.clearInterval(timer);
                reject(new Error("WebRTC connection timed out. A TURN relay may be required."));
              }
            }, 100);
          });
        }
        await transmit(pending);
      } catch (caught) {
        const message = caught instanceof Error ? caught.message : "Connection failed.";
        setSession((prev) =>
          prev && prev.id === pending.requestId
            ? { ...prev, status: "error", error: message, deadlineAt: undefined }
            : prev,
        );
        toast({ title: "Nearby transfer failed", description: message, tone: "error" });
      }
    },
    [getConnection, sendSignal, toast, transmit],
  );

  const respond = useCallback(
    (request: TransferRequest, accepted: boolean) => {
      sendSignal(request.from, {
        type: "transfer-response",
        requestId: request.requestId,
        accepted,
      });
      incoming.current.delete(request.requestId);
      if (accepted) {
        const total = request.files.reduce((sum, file) => sum + file.size, 0);
        const isText = request.files.length === 0 && Boolean(request.text);
        setSession({
          id: request.requestId,
          direction: "receive",
          peerId: request.from,
          peerName: request.name,
          status: "connecting",
          fileName: request.files[0]?.name || "Clipboard / text snippet",
          fileCount: Math.max(1, request.files.length),
          totalBytes: isText ? new TextEncoder().encode(request.text || "").byteLength : total,
          transferredBytes: 0,
          speedBps: 0,
          startedAt: Date.now(),
          deadlineAt: Date.now() + CONNECT_TIMEOUT_MS,
          isText,
        });
        const trusted = JSON.parse(
          localStorage.getItem("blinkdrop:trusted:devices") || "[]",
        ) as string[];
        localStorage.setItem(
          "blinkdrop:trusted:devices",
          JSON.stringify(Array.from(new Set([...trusted, request.from]))),
        );
      }
    },
    [sendSignal],
  );

  useEffect(() => {
    signalHandler.current = (from, signal) => {
      if (signal.type === "transfer-request") {
        const request: TransferRequest = {
          requestId: String(signal.requestId),
          from,
          name: String(signal.name || "Nearby device"),
          files: Array.isArray(signal.files) ? (signal.files as TransferRequest["files"]) : [],
          text: typeof signal.text === "string" ? signal.text : undefined,
        };
        incoming.current.set(request.requestId, request);
        const trusted = (
          JSON.parse(localStorage.getItem("blinkdrop:trusted:devices") || "[]") as string[]
        ).includes(from);
        if (trustedRef.current && trusted) {
          respond(request, true);
          toast({ title: "Trusted device auto-accepted", description: request.name });
        } else {
          toast({
            title: `${request.name} wants to send`,
            description: request.files.length
              ? `${request.files.length} files · ${formatBytes(
                  request.files.reduce((sum, file) => sum + file.size, 0),
                )}`
              : "Text snippet",
            persistent: true,
            actions: [
              { label: "Accept", onClick: () => respond(request, true) },
              { label: "Decline", tone: "danger", onClick: () => respond(request, false) },
            ],
          });
        }
      }

      if (signal.type === "transfer-response") {
        const reqId = String(signal.requestId);
        const acceptTimer = acceptTimers.current.get(reqId);
        if (acceptTimer) {
          window.clearTimeout(acceptTimer);
          acceptTimers.current.delete(reqId);
        }
        const pending = outgoing.current.get(reqId);
        if (!pending) return;
        outgoing.current.delete(pending.requestId);
        if (signal.accepted) {
          void beginSender(pending);
        } else {
          setSession((prev) =>
            prev && prev.id === reqId
              ? {
                  ...prev,
                  status: "declined",
                  error: `${prev.peerName} declined this transfer request.`,
                  deadlineAt: undefined,
                }
              : prev,
          );
          toast({
            title: "Transfer declined",
            description: "The nearby device declined this request.",
          });
        }
      }

      if (signal.type === "offer") {
        void (async () => {
          const pc = await getConnection(from, false, true);
          await pc.setRemoteDescription(signal.sdp as RTCSessionDescriptionInit);
          await flushPendingIce(from, pc);
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          sendSignal(from, {
            type: "answer",
            requestId: signal.requestId,
            sdp: pc.localDescription?.toJSON(),
          });
        })().catch(() => {
          setSession((prev) =>
            prev && prev.peerId === from
              ? { ...prev, status: "error", error: "Could not accept WebRTC offer." }
              : prev,
          );
          toast({ title: "Could not accept WebRTC offer", tone: "error" });
        });
      }

      if (signal.type === "answer") {
        const pc = connections.current.get(from);
        if (!pc) return;
        void pc
          .setRemoteDescription(signal.sdp as RTCSessionDescriptionInit)
          .then(() => flushPendingIce(from, pc))
          .catch(() => undefined);
      }

      if (signal.type === "ice" && signal.candidate) {
        const candidate = signal.candidate as RTCIceCandidateInit;
        const pc = connections.current.get(from);
        if (!pc || !pc.remoteDescription) {
          const queue = pendingIce.current.get(from) || [];
          queue.push(candidate);
          pendingIce.current.set(from, queue);
          return;
        }
        void pc.addIceCandidate(candidate).catch(() => undefined);
      }
    };
  });

  const sendTo = useCallback(
    (peer: Peer, payload: OutgoingPayload) => {
      if (!adapter.current || !selfRef.current) {
        toast({ title: "Still joining room", description: "Try again when discovery is connected." });
        return;
      }
      if (!payload.files.length && !payload.text) return;
      const requestId = generateShortId(12);
      const isText = payload.files.length === 0 && Boolean(payload.text);
      const totalBytes = isText
        ? new TextEncoder().encode(payload.text || "").byteLength
        : payload.files.reduce((sum, file) => sum + file.size, 0);

      const request: PendingOutgoing = {
        requestId,
        from: selfRef.current.id,
        to: peer.id,
        name: selfRef.current.name,
        files: payload.files.map((file) => ({
          name: (file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name,
          size: file.size,
          type: file.type,
        })),
        text: payload.text,
        payload,
      };
      outgoing.current.set(requestId, request);
      setSession({
        id: requestId,
        direction: "send",
        peerId: peer.id,
        peerName: peer.name,
        peerRoute: peer.route,
        status: "waiting",
        fileName: request.files[0]?.name || "Clipboard / text snippet",
        fileCount: Math.max(1, request.files.length),
        totalBytes,
        transferredBytes: 0,
        speedBps: 0,
        startedAt: Date.now(),
        deadlineAt: Date.now() + ACCEPT_TIMEOUT_MS,
        isText,
      });

      const timer = window.setTimeout(() => {
        if (outgoing.current.has(requestId)) {
          outgoing.current.delete(requestId);
          setSession((prev) =>
            prev && prev.id === requestId
              ? {
                  ...prev,
                  status: "error",
                  error: `No response from ${peer.name}. Keep BlinkDrop open on their screen and try again.`,
                  deadlineAt: undefined,
                }
              : prev,
          );
        }
        acceptTimers.current.delete(requestId);
      }, ACCEPT_TIMEOUT_MS);
      acceptTimers.current.set(requestId, timer);

      sendSignal(peer.id, {
        type: "transfer-request",
        requestId,
        name: request.name,
        files: request.files,
        text: payload.text,
      });
      setPeerProgress((value) => ({ ...value, [peer.id]: 0 }));
    },
    [sendSignal, toast],
  );

  const dismissSession = useCallback(() => setSession(null), []);

  const updateName = (name: string) => {
    if (!selfRef.current) return;
    const next = { ...selfRef.current, name: name.slice(0, 40) };
    selfRef.current = next;
    setSelf(next);
    localStorage.setItem("blinkdrop:device:name", next.name);
    adapter.current?.updateSelf(next);
  };

  const joinCode = useCallback((code: string) => {
    if (!/^\d{6}$/.test(code)) return;
    setRoom(`room_${code}`);
    history.replaceState(null, "", `/nearby?room=${code}`);
  }, []);

  const createPairRoom = useCallback(() => {
    const code = generatePickupCode();
    joinCode(code);
    return code;
  }, [joinCode]);

  const leavePairRoom = useCallback(() => {
    history.replaceState(null, "", "/nearby");
    if (lanRoom) {
      setRoom(lanRoom);
    } else {
      void fetch("/api/network-room")
        .then((response) => response.json())
        .then((data: { room?: string }) => {
          if (data.room) {
            setLanRoom(data.room);
            setRoom(data.room);
          }
        })
        .catch(() => undefined);
    }
  }, [lanRoom]);

  const changeTrusted = (value: boolean) => {
    setTrustedOnly(value);
    localStorage.setItem("blinkdrop:trusted:auto", String(value));
  };

  return {
    self,
    room,
    peers,
    mode,
    signalError,
    notice,
    received,
    peerProgress,
    session,
    dismissSession,
    sendTo,
    updateName,
    joinCode,
    createPairRoom,
    leavePairRoom,
    trustedOnly,
    changeTrusted,
  };
}
