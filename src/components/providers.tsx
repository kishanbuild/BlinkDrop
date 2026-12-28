"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { Check, Info, TriangleAlert, X } from "lucide-react";
import { SPRING_SMOOTH } from "@/lib/motion";
import { readJsonStorage, writeJsonStorage } from "@/lib/storage";

const HISTORY_KEY = "blinkdrop:history:v1";

export type Transfer = {
  id: string;
  name: string;
  size: number;
  kind: "vault" | "p2p-send" | "p2p-receive";
  status: "active" | "complete" | "error" | "revoked";
  progress: number;
  speed?: number;
  eta?: number;
  shortUrl?: string;
  deleteToken?: string;
  dropId?: string;
  createdAt: number;
  detail?: string;
};

export type ToastAction = {
  label: string;
  onClick: () => void;
  tone?: "primary" | "danger";
};

type ToastItem = {
  id: number;
  title: string;
  description?: string;
  tone?: "success" | "error" | "info";
  actions?: ToastAction[];
  persistent?: boolean;
};

type AppContextValue = {
  transfers: Transfer[];
  hydrated: boolean;
  upsertTransfer: (transfer: Transfer) => void;
  clearHistory: () => void;
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  toast: (toast: Omit<ToastItem, "id">) => number;
  dismissToast: (id: number) => void;
};

const AppContext = createContext<AppContextValue | null>(null);

export const useApp = () => {
  const value = useContext(AppContext);
  if (!value) throw new Error("useApp must be used inside AppProvider");
  return value;
};

export function AppProvider({ children }: { children: ReactNode }) {
  const [transfers, setTransfers] = useState<Transfer[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const toastId = useRef(0);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const saved = readJsonStorage<Transfer[]>(HISTORY_KEY, []);
      setTransfers(
        saved.map((item) =>
          item.status === "active"
            ? { ...item, status: "error", detail: "Interrupted when this tab closed" }
            : item,
        ),
      );
      setHydrated(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    const timer = window.setTimeout(
      () => writeJsonStorage(HISTORY_KEY, transfers.slice(0, 60)),
      250,
    );
    return () => window.clearTimeout(timer);
  }, [transfers, hydrated]);

  const dismissToast = useCallback(
    (id: number) => setToasts((items) => items.filter((item) => item.id !== id)),
    [],
  );

  const toast = useCallback(
    (input: Omit<ToastItem, "id">) => {
      const id = ++toastId.current;
      setToasts((items) => [...items.slice(-3), { ...input, id }]);
      if (!input.persistent) {
        window.setTimeout(() => dismissToast(id), input.actions ? 8000 : 4500);
      }
      return id;
    },
    [dismissToast],
  );

  const upsertTransfer = useCallback(
    (transfer: Transfer) =>
      setTransfers((items) => {
        const exists = items.some((item) => item.id === transfer.id);
        const next = exists
          ? items.map((item) =>
              item.id === transfer.id ? { ...item, ...transfer } : item,
            )
          : [transfer, ...items];
        return next.slice(0, 60);
      }),
    [],
  );

  const clearHistory = useCallback(() => setTransfers([]), []);

  const value = useMemo(
    () => ({
      transfers,
      hydrated,
      upsertTransfer,
      clearHistory,
      drawerOpen,
      setDrawerOpen,
      toast,
      dismissToast,
    }),
    [transfers, hydrated, upsertTransfer, clearHistory, drawerOpen, toast, dismissToast],
  );

  return (
    <AppContext.Provider value={value}>
      <MotionConfig reducedMotion="user">
        {children}
        <ToastStack toasts={toasts} dismiss={dismissToast} />
      </MotionConfig>
    </AppContext.Provider>
  );
}

function ToastStack({
  toasts,
  dismiss,
}: {
  toasts: ToastItem[];
  dismiss: (id: number) => void;
}) {
  return (
    <div
      className="pointer-events-none fixed bottom-[calc(78px+env(safe-area-inset-bottom))] right-3 z-[100] flex w-[calc(100%-24px)] max-w-[380px] flex-col gap-2 md:bottom-5 md:right-5"
      aria-live="polite"
    >
      <AnimatePresence initial={false}>
        {toasts.map((item) => (
          <motion.div
            key={item.id}
            layout
            initial={{ opacity: 0, y: 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, x: 24, scale: 0.97 }}
            transition={SPRING_SMOOTH}
            className="pointer-events-auto rounded-xl border border-hairline bg-elevated p-3"
            style={{ boxShadow: "var(--specular), 0 16px 48px rgba(0,0,0,.24)" }}
          >
            <div className="flex items-start gap-3">
              <span
                className="mt-0.5"
                style={{
                  color:
                    item.tone === "error"
                      ? "var(--danger)"
                      : item.tone === "success"
                        ? "var(--success)"
                        : "var(--text-secondary)",
                }}
              >
                {item.tone === "error" ? (
                  <TriangleAlert size={16} strokeWidth={1.5} />
                ) : item.tone === "success" ? (
                  <Check size={16} strokeWidth={1.5} />
                ) : (
                  <Info size={16} strokeWidth={1.5} />
                )}
              </span>
              <div className="min-w-0 flex-1">
                <p className="m-0 text-[13px] font-medium text-primary">{item.title}</p>
                {item.description && (
                  <p className="mb-0 mt-1 break-words text-[11px] leading-relaxed text-secondary">
                    {item.description}
                  </p>
                )}
                {item.actions && (
                  <div className="mt-3 flex gap-2">
                    {item.actions.map((action) => (
                      <button
                        key={action.label}
                        type="button"
                        onClick={() => {
                          action.onClick();
                          dismiss(item.id);
                        }}
                        className={`min-h-8 rounded-md border px-3 text-[11px] font-medium transition-transform duration-150 active:scale-[0.97] ${
                          action.tone === "danger"
                            ? "border-hairline text-secondary hover:text-primary"
                            : "border-primary bg-primary text-canvas"
                        }`}
                      >
                        {action.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <button
                type="button"
                className="icon-btn -mr-1 -mt-1 h-7 w-7"
                onClick={() => dismiss(item.id)}
                aria-label="Dismiss notification"
              >
                <X size={14} strokeWidth={1.5} />
              </button>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
