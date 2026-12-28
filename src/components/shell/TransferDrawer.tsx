"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Download, History, Link2, Send, Trash2, X } from "lucide-react";
import { QrFrame } from "@/components/visuals/QrFrame";
import { useApp, type Transfer } from "@/components/providers";
import { SPRING_SMOOTH } from "@/lib/motion";
import { formatBytes, formatDuration } from "@/lib/share";

export function TransferDrawer() {
  const {
    transfers,
    hydrated,
    drawerOpen,
    setDrawerOpen,
    clearHistory,
    upsertTransfer,
    toast,
  } = useApp();
  const [qr, setQr] = useState<string | null>(null);
  const mobileSheet = typeof window !== "undefined" && window.innerWidth < 768;

  const revoke = async (item: Transfer) => {
    if (!item.dropId || !item.deleteToken) return;
    const response = await fetch(`/api/drops/${item.dropId}/revoke`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ deleteToken: item.deleteToken }),
    });
    if (response.ok) {
      upsertTransfer({ ...item, status: "revoked", progress: 1 });
      toast({
        title: "Drop revoked",
        description: "The object was removed and the short link no longer resolves.",
        tone: "success",
      });
    } else {
      const data = (await response.json()) as { error?: string };
      toast({ title: "Could not revoke drop", description: data.error, tone: "error" });
    }
  };

  return (
    <AnimatePresence>
      {drawerOpen && (
        <motion.div
          className="fixed inset-0 z-[75] bg-black/45 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setDrawerOpen(false);
          }}
        >
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label="Transfer queue and history"
            drag={mobileSheet ? "y" : false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={0.18}
            onDragEnd={(_, info) => {
              if (mobileSheet && (info.offset.y > 110 || info.velocity.y > 700)) {
                setDrawerOpen(false);
              }
            }}
            initial={mobileSheet ? { y: "100%" } : { x: "100%" }}
            animate={{ x: 0, y: 0 }}
            exit={mobileSheet ? { y: "100%" } : { x: "100%" }}
            transition={SPRING_SMOOTH}
            className="absolute inset-x-0 bottom-0 flex h-[82dvh] flex-col rounded-t-2xl border border-hairline bg-surface md:inset-y-0 md:left-auto md:h-full md:w-[430px] md:rounded-none md:border-y-0 md:border-r-0"
          >
            <div className="mx-auto mt-2 h-1 w-8 rounded-full bg-hairline-strong md:hidden" />
            <div className="flex h-16 items-center justify-between border-b border-hairline px-5">
              <div>
                <h2 className="m-0 text-sm font-medium">Transfer Queue</h2>
                <p className="m-0 mt-1 text-[10px] text-muted">
                  Live activity &amp; locally stored creator tokens
                </p>
              </div>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close transfer history"
              >
                <X size={17} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-3">
              {!hydrated ? (
                <div className="space-y-2">
                  {[1, 2, 3].map((item) => (
                    <div key={item} className="h-24 animate-pulse rounded-xl bg-elevated" />
                  ))}
                </div>
              ) : transfers.length ? (
                <motion.div layout className="space-y-2">
                  {transfers.map((item) => (
                    <motion.article
                      layout
                      key={item.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="rounded-xl border border-hairline bg-canvas p-3.5"
                    >
                      <div className="flex items-start gap-3">
                        <span className="mt-0.5 text-secondary">
                          {item.kind === "vault" ? (
                            <Link2 size={16} strokeWidth={1.5} />
                          ) : item.kind === "p2p-send" ? (
                            <Send size={16} strokeWidth={1.5} />
                          ) : (
                            <Download size={16} strokeWidth={1.5} />
                          )}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <p
                              className="m-0 truncate text-[12px] font-medium"
                              title={item.name}
                            >
                              {item.name}
                            </p>
                            <span className="numeric ml-auto shrink-0 text-[10px] text-muted">
                              {formatBytes(item.size)}
                            </span>
                          </div>
                          <p className="mb-0 mt-1 truncate text-[10px] text-muted">
                            {item.status === "active" ? (
                              <span className="numeric">
                                {Math.round(item.progress * 100)}%{" "}
                                {item.speed ? `· ${formatBytes(item.speed)}/s` : ""}{" "}
                                {item.eta !== undefined
                                  ? `· ${formatDuration(item.eta)} left`
                                  : ""}
                              </span>
                            ) : (
                              item.detail ||
                              (item.status === "complete"
                                ? "Completed · original bytes preserved"
                                : item.status === "revoked"
                                  ? "Revoked by creator"
                                  : "Transfer failed")
                            )}
                          </p>
                        </div>
                      </div>

                      <div className="mt-3 h-1 overflow-hidden rounded-full bg-elevated">
                        <div
                          className="h-full rounded-full transition-[width] duration-200"
                          style={{
                            width: `${item.progress * 100}%`,
                            background:
                              item.status === "error" || item.status === "revoked"
                                ? "var(--danger)"
                                : item.status === "complete"
                                  ? "var(--success)"
                                  : "var(--text-primary)",
                          }}
                        />
                      </div>

                      {item.shortUrl && (
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            className="min-h-7 rounded-md border border-hairline px-2 text-[10px] text-secondary hover:text-primary"
                            onClick={() =>
                              void navigator.clipboard
                                .writeText(item.shortUrl || "")
                                .then(() => toast({ title: "Link copied", tone: "success" }))
                                .catch(() =>
                                  toast({ title: "Copy failed", tone: "error" }),
                                )
                            }
                          >
                            Copy Link
                          </button>
                          <button
                            type="button"
                            className="min-h-7 rounded-md border border-hairline px-2 text-[10px] text-secondary hover:text-primary"
                            onClick={() => setQr(qr === item.id ? null : item.id)}
                          >
                            Show QR
                          </button>
                          {item.status !== "revoked" && item.deleteToken && (
                            <button
                              type="button"
                              className="min-h-7 rounded-md border border-hairline px-2 text-[10px] hover:opacity-80"
                              style={{ color: "var(--danger)" }}
                              onClick={() => void revoke(item)}
                            >
                              Revoke Drop
                            </button>
                          )}
                        </div>
                      )}

                      {qr === item.id && item.shortUrl && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          className="overflow-hidden pt-4 text-center"
                        >
                          <QrFrame value={item.shortUrl} size={130} />
                        </motion.div>
                      )}
                    </motion.article>
                  ))}
                </motion.div>
              ) : (
                <div className="grid h-full place-items-center text-center">
                  <div>
                    <History size={42} strokeWidth={1} className="mx-auto text-muted" />
                    <p className="mt-4 text-sm text-secondary">No transfers yet</p>
                    <p className="mx-auto mt-2 max-w-[240px] text-[11px] leading-relaxed text-muted">
                      Completed drops and their revoke tokens stay in this browser. Nothing here
                      is an account or cloud history.
                    </p>
                  </div>
                </div>
              )}
            </div>

            {transfers.length > 0 && (
              <div className="border-t border-hairline p-3">
                <button
                  type="button"
                  onClick={clearHistory}
                  className="btn-secondary w-full text-[11px]"
                >
                  <Trash2 size={13} />
                  Clear Local History
                </button>
              </div>
            )}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
