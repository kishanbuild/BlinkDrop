"use client";
export type Peer = { id: string; name: string; device: "phone" | "laptop" | "tablet" | "desktop"; route?: "LAN" | "STUN" | "TURN"; connected?: boolean };
export type Signal = { type: string; [key: string]: unknown };
export interface SignalingAdapter {
  mode: "supabase" | "broadcast";
  send: (to: string, signal: Signal) => void;
  leave: () => void;
}

export async function createSignalingAdapter(room: string, self: Peer, onPeers: (peers: Peer[]) => void, onSignal: (from: string, signal: Signal) => void): Promise<SignalingAdapter> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL; const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (supabaseUrl && anon) {
    try {
      const { createClient } = await import("@supabase/supabase-js"); const client = createClient(supabaseUrl, anon);
      const channel = client.channel(`blinkdrop:${room}`, { config: { presence: { key: self.id } } });
      channel.on("presence", { event: "sync" }, () => {
        const state = channel.presenceState() as Record<string, Peer[]>;
        const peers = Object.values(state).flat().filter((peer) => peer && peer.id !== self.id).map((peer) => ({ id: peer.id, name: String(peer.name).slice(0,40), device: peer.device || "laptop" }));
        onPeers(peers);
      }).on("broadcast", { event: "signal" }, ({ payload }) => {
        const message = payload as { to?: string; from?: string; signal?: Signal };
        if (message.to === self.id && message.from && message.signal) onSignal(message.from, message.signal);
      });
      channel.subscribe((status) => { if (status === "SUBSCRIBED") void channel.track(self); });
      return { mode: "supabase", send: (to, signal) => { void channel.send({ type: "broadcast", event: "signal", payload: { to, from: self.id, signal } }); }, leave: () => { void channel.untrack(); void client.removeChannel(channel); } };
    } catch {
      // Fall through to an explicitly labeled local adapter; no peers are simulated.
    }
  }
  const channel = new BroadcastChannel(`blinkdrop:${room}`); const seen = new Map<string, { peer: Peer; at: number }>();
  const publishPeers = () => onPeers(Array.from(seen.values()).filter(({ at }) => Date.now() - at < 7000).map(({ peer }) => peer));
  channel.onmessage = (event: MessageEvent) => {
    const message = event.data as { kind: string; peer?: Peer; to?: string; from?: string; signal?: Signal };
    if (message.kind === "presence" && message.peer?.id && message.peer.id !== self.id) { seen.set(message.peer.id, { peer: message.peer, at: Date.now() }); publishPeers(); if (event.data.kind === "presence") channel.postMessage({ kind: "presence-reply", peer: self }); }
    if (message.kind === "presence-reply" && message.peer?.id && message.peer.id !== self.id) { seen.set(message.peer.id, { peer: message.peer, at: Date.now() }); publishPeers(); }
    if (message.kind === "leave" && message.peer?.id) { seen.delete(message.peer.id); publishPeers(); }
    if (message.kind === "signal" && message.to === self.id && message.from && message.signal) onSignal(message.from, message.signal);
  };
  channel.postMessage({ kind: "presence", peer: self });
  const heartbeat = window.setInterval(() => { channel.postMessage({ kind: "presence", peer: self }); publishPeers(); }, 2500);
  return { mode: "broadcast", send: (to, signal) => channel.postMessage({ kind: "signal", to, from: self.id, signal }), leave: () => { window.clearInterval(heartbeat); channel.postMessage({ kind: "leave", peer: self }); channel.close(); } };
}
