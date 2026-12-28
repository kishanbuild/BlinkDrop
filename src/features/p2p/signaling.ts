"use client";

export type Peer = {
  id: string;
  name: string;
  device: "phone" | "laptop" | "tablet" | "desktop";
  route?: "LAN" | "STUN" | "TURN";
  connected?: boolean;
};

export type Signal = { type: string; [key: string]: unknown };

export type SignalingStatus = "connecting" | "connected" | "error";

export interface SignalingAdapter {
  mode: "supabase" | "broadcast";
  send: (to: string, signal: Signal) => void;
  updateSelf: (peer: Peer) => void;
  leave: () => void;
}

function normalizePeer(raw: Partial<Peer>): Peer | null {
  if (!raw.id || typeof raw.id !== "string") return null;
  const device =
    raw.device === "phone" || raw.device === "tablet" || raw.device === "desktop"
      ? raw.device
      : "laptop";
  return {
    id: raw.id,
    name: String(raw.name || "Nearby device").slice(0, 40),
    device,
  };
}

export async function createSignalingAdapter(
  room: string,
  self: Peer,
  onPeers: (peers: Peer[]) => void,
  onSignal: (from: string, signal: Signal) => void,
  onStatus?: (status: SignalingStatus, message?: string) => void,
): Promise<SignalingAdapter> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  let currentSelf = self;

  if (supabaseUrl && anon) {
    try {
      const { createClient } = await import("@supabase/supabase-js");
      const client = createClient(supabaseUrl, anon, {
        realtime: { params: { eventsPerSecond: 20 } },
      });
      const channel = client.channel(`blinkdrop:${room}`, {
        config: {
          presence: { key: self.id },
          broadcast: { self: false, ack: false },
        },
      });

      const publishPresence = () => {
        const state = channel.presenceState() as Record<string, Partial<Peer>[]>;
        const deduped = new Map<string, Peer>();
        for (const entries of Object.values(state)) {
          for (const raw of entries) {
            const peer = normalizePeer(raw);
            if (peer && peer.id !== currentSelf.id) {
              deduped.set(peer.id, peer);
            }
          }
        }
        onPeers(Array.from(deduped.values()));
      };

      channel
        .on("presence", { event: "sync" }, publishPresence)
        .on("presence", { event: "join" }, publishPresence)
        .on("presence", { event: "leave" }, publishPresence)
        .on("broadcast", { event: "signal" }, ({ payload }) => {
          const message = payload as { to?: string; from?: string; signal?: Signal };
          if (message.to === currentSelf.id && message.from && message.signal) {
            onSignal(message.from, message.signal);
          }
        });

      channel.subscribe((status, err) => {
        if (status === "SUBSCRIBED") {
          void channel.track(currentSelf);
          onStatus?.("connected", "Realtime signaling ready.");
        } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          onStatus?.(
            "error",
            err?.message
              ? `Signaling error: ${err.message}`
              : "Realtime signaling interrupted. Check connectivity or retry.",
          );
        } else if (status === "CLOSED") {
          onStatus?.("connecting");
        }
      });

      return {
        mode: "supabase",
        send: (to, signal) => {
          void channel
            .send({
              type: "broadcast",
              event: "signal",
              payload: { to, from: currentSelf.id, signal },
            })
            .then((result) => {
              if (result !== "ok") {
                onStatus?.(
                  "error",
                  "Could not deliver signaling message to the peer. Check your connection and retry.",
                );
              }
            });
        },
        updateSelf: (peer) => {
          currentSelf = peer;
          void channel.track(peer);
        },
        leave: () => {
          void channel.untrack();
          void client.removeChannel(channel);
        },
      };
    } catch {
      onStatus?.(
        "error",
        "Supabase Realtime failed to initialize. Falling back to same-browser signaling.",
      );
    }
  }

  const channel = new BroadcastChannel(`blinkdrop:${room}`);
  const seen = new Map<string, { peer: Peer; at: number }>();

  const publishPeers = () => {
    const now = Date.now();
    for (const [id, entry] of seen.entries()) {
      if (now - entry.at >= 7000) seen.delete(id);
    }
    onPeers(Array.from(seen.values()).map(({ peer }) => peer));
  };

  channel.onmessage = (event: MessageEvent) => {
    const message = event.data as {
      kind: string;
      peer?: Partial<Peer>;
      to?: string;
      from?: string;
      signal?: Signal;
    };
    if (message.kind === "presence" || message.kind === "presence-reply") {
      const peer = message.peer ? normalizePeer(message.peer) : null;
      if (peer && peer.id !== currentSelf.id) {
        seen.set(peer.id, { peer, at: Date.now() });
        publishPeers();
        if (message.kind === "presence") {
          channel.postMessage({ kind: "presence-reply", peer: currentSelf });
        }
      }
      return;
    }
    if (message.kind === "leave" && message.peer?.id) {
      seen.delete(message.peer.id);
      publishPeers();
      return;
    }
    if (
      message.kind === "signal" &&
      message.to === currentSelf.id &&
      message.from &&
      message.signal
    ) {
      onSignal(message.from, message.signal);
    }
  };

  channel.postMessage({ kind: "presence", peer: currentSelf });
  onStatus?.("connected", "Local same-browser adapter active.");

  const heartbeat = window.setInterval(() => {
    channel.postMessage({ kind: "presence", peer: currentSelf });
    publishPeers();
  }, 2500);

  return {
    mode: "broadcast",
    send: (to, signal) =>
      channel.postMessage({ kind: "signal", to, from: currentSelf.id, signal }),
    updateSelf: (peer) => {
      currentSelf = peer;
      channel.postMessage({ kind: "presence", peer });
    },
    leave: () => {
      window.clearInterval(heartbeat);
      channel.postMessage({ kind: "leave", peer: currentSelf });
      channel.close();
    },
  };
}
