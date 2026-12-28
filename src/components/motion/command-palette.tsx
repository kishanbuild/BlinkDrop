"use client";
// Adapted from beui.dev/components/blocks/command-palette (zero extra dependencies)

import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from "motion/react";
import { Search, type LucideIcon } from "lucide-react";
import {
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { createPortal } from "react-dom";
import { EASE_OUT } from "@/lib/ease";
import { useFocusTrap } from "@/lib/hooks/use-focus-trap";
import { useOnOpen } from "@/lib/hooks/use-on-open";
import { useRowCursor } from "@/lib/hooks/use-row-cursor";
import { useTouchCapable } from "@/lib/hooks/use-touch-capable";
import { PresenceGate } from "@/lib/presence-gate";
import { useScrollLock } from "@/lib/scroll-lock";
import { searchCommands } from "@/lib/command-search";

export type CommandItem = {
  id: string;
  label: string;
  group?: string;
  hint?: string;
  keywords?: string[];
  icon?: LucideIcon;
  badge?: ReactNode;
  onSelect: () => void;
};

export const commandPaletteMessages = {
  placeholder: "Type a command or search…",
  empty: "No results found.",
  close: "Close command palette",
  dialog: "Command palette",
  list: "Commands",
  results: "Results",
  navigate: "Navigate",
  select: "Select",
  dismiss: "Close",
  recent: "Recent",
  clearRecent: "Clear recent",
};

export type CommandPaletteMessages = typeof commandPaletteMessages;

export interface CommandPaletteProps {
  items: CommandItem[];
  shortcut?: string;
  placeholder?: string;
  emptyMessage?: string;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  labels?: Partial<CommandPaletteMessages>;
  recent?: boolean | string;
  recentLimit?: number;
  className?: string;
}

const RECENT_KEY = "blinkdrop:palette:recent";

function readRecent(key: string): string[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
    return Array.isArray(value)
      ? value.filter((id): id is string => typeof id === "string")
      : [];
  } catch {
    return [];
  }
}

function writeRecent(key: string, ids: string[]) {
  try {
    if (ids.length) localStorage.setItem(key, JSON.stringify(ids));
    else localStorage.removeItem(key);
  } catch {
    // Storage blocked (private mode, quota).
  }
}

function subscribeNoop() {
  return () => {};
}

const PANEL_IN = { duration: 0.18, ease: EASE_OUT } as const;
const PANEL_OUT = { duration: 0.14, ease: EASE_OUT } as const;
const DROP_PX = 8;
const HIGHLIGHT = { duration: 0.15, ease: EASE_OUT } as const;

const LIST_PAD = 16;
const GROUP_LABEL = 26;
const GROUP_GAP = 8;
const ROW = 38;
const LIST_MIN = 160;
const LIST_MAX = 368;

const KEY =
  "inline-flex h-5 min-w-5 items-center justify-center rounded-md border border-hairline px-1.5 font-mono text-[10px] text-muted";

export function CommandPalette({
  items,
  shortcut = "k",
  placeholder: placeholderProp,
  emptyMessage: emptyMessageProp,
  open: controlledOpen,
  onOpenChange,
  labels,
  recent = false,
  recentLimit = 5,
  className = "",
}: CommandPaletteProps) {
  const merged = useMemo(
    () => ({ ...commandPaletteMessages, ...labels }),
    [labels],
  );
  const placeholder = placeholderProp ?? merged.placeholder;
  const emptyMessage = emptyMessageProp ?? merged.empty;

  const [internalOpen, setInternalOpen] = useState(false);
  const controlled = controlledOpen !== undefined;
  const open = controlled ? controlledOpen : internalOpen;
  const setOpen = useCallback(
    (v: boolean) => {
      if (!controlled) setInternalOpen(v);
      onOpenChange?.(v);
    },
    [controlled, onOpenChange],
  );

  const [query, setQuery] = useState("");
  const mounted = useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false,
  );
  const uid = useId();
  const reduce = useReducedMotion();
  const canTouch = useTouchCapable();
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const rowRefs = useRef<Map<number, HTMLButtonElement>>(new Map());

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        (e.metaKey || e.ctrlKey) &&
        e.key.toLowerCase() === shortcut.toLowerCase()
      ) {
        e.preventDefault();
        setOpen(!open);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, shortcut, setOpen]);

  const close = useCallback(() => setOpen(false), [setOpen]);
  useFocusTrap(open && mounted, panelRef, { onEscape: close });
  useScrollLock(open);

  const filtered = useMemo(() => searchCommands(items, query), [items, query]);

  const recentKey = recent
    ? typeof recent === "string"
      ? recent
      : RECENT_KEY
    : null;
  const [recentIds, setRecentIds] = useState<string[]>(() =>
    open && recentKey ? readRecent(recentKey) : [],
  );
  const recentItems = useMemo(
    () =>
      recentIds
        .map((id) => items.find((it) => it.id === id))
        .filter((it): it is CommandItem => Boolean(it))
        .slice(0, recentLimit),
    [recentIds, items, recentLimit],
  );
  const showRecent = recentItems.length > 0 && query.trim() === "";
  const hasIcons = useMemo(() => items.some((it) => it.icon), [items]);

  const listHeight = useMemo(() => {
    const groups =
      new Set(items.map((it) => it.group ?? "")).size +
      (recentItems.length ? 1 : 0);
    return (
      LIST_PAD +
      groups * GROUP_LABEL +
      Math.max(0, groups - 1) * GROUP_GAP +
      items.length * ROW
    );
  }, [items, recentItems.length]);

  const grouped = useMemo(() => {
    const map = new Map<string, CommandItem[]>();
    const listed = new Set(showRecent ? recentItems : []);
    filtered.forEach((it) => {
      if (listed.has(it)) return;
      const g = it.group ?? merged.results;
      const groupItems = map.get(g) ?? [];
      groupItems.push(it);
      map.set(g, groupItems);
    });
    const groups = Array.from(map.entries());
    return showRecent
      ? ([[merged.recent, recentItems] as [string, CommandItem[]], ...groups])
      : groups;
  }, [filtered, merged.results, merged.recent, showRecent, recentItems]);

  const rows = useMemo(() => grouped.flatMap(([, list]) => list), [grouped]);
  const { activeIndex: active, moveTo, moveActive } = useRowCursor(rows, query);
  const visibleHeight = Math.min(Math.max(listHeight, LIST_MIN), LIST_MAX);

  useOnOpen(open, () => {
    setQuery("");
    moveTo(null);
    if (recentKey) setRecentIds(readRecent(recentKey));
  });

  const select = (it: CommandItem) => {
    if (recentKey) {
      const next = [it.id, ...readRecent(recentKey).filter((id) => id !== it.id)].slice(
        0,
        recentLimit,
      );
      writeRecent(recentKey, next);
      setRecentIds(next);
    }
    it.onSelect();
    setOpen(false);
  };

  const clearRecent = () => {
    if (recentKey) writeRecent(recentKey, []);
    setRecentIds([]);
    inputRef.current?.focus();
  };

  useEffect(() => {
    if (!open) return;
    const frame = requestAnimationFrame(() => inputRef.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [open]);

  useEffect(() => {
    if (!open || rows.length === 0) return;
    if (active === 0) {
      listRef.current?.scrollTo({ top: 0 });
    } else {
      rowRefs.current.get(active)?.scrollIntoView({ block: "nearest" });
    }
  }, [active, open, rows.length]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      moveActive(1);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      moveActive(-1);
    } else if (e.key === "Enter") {
      if (e.nativeEvent.isComposing || e.keyCode === 229) return;
      if (e.target !== inputRef.current) return;
      e.preventDefault();
      const it = rows[active];
      if (it) select(it);
    }
  };

  if (!mounted) return null;

  let runningIndex = 0;

  return createPortal(
    <AnimatePresence initial={false}>
      {open ? (
        <PresenceGate key="backdrop">
          {({ gate }) => (
            <motion.button
              type="button"
              aria-label={merged.close}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, transition: PANEL_OUT }}
              transition={PANEL_IN}
              {...gate}
              onClick={() => setOpen(false)}
              className="pointer-events-auto fixed inset-0 z-[100] bg-black/50 backdrop-blur-[2px]"
            />
          )}
        </PresenceGate>
      ) : null}

      {open ? (
        <PresenceGate key="panel-layer">
          {({ isPresent, gate }) => (
            <div
              inert={!isPresent}
              className="pointer-events-none fixed inset-x-4 bottom-4 top-[16vh] z-[100] flex items-start justify-center"
            >
              <motion.div
                ref={panelRef}
                tabIndex={-1}
                role="dialog"
                aria-modal="true"
                aria-label={merged.dialog}
                initial={{ opacity: 0, y: reduce ? 0 : -DROP_PX }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: reduce ? 0 : -DROP_PX, transition: PANEL_OUT }}
                transition={PANEL_IN}
                {...gate}
                onKeyDown={onKeyDown}
                className={`pointer-events-auto flex w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-hairline-strong bg-surface shadow-[0_24px_64px_-16px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.06)] outline-none ${className}`}
              >
                <div className="flex items-center gap-3 border-b border-hairline px-4">
                  <Search aria-hidden="true" className="h-4 w-4 shrink-0 text-muted" />
                  <input
                    ref={inputRef}
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={placeholder}
                    role="combobox"
                    aria-expanded="true"
                    aria-controls={`${uid}-list`}
                    aria-activedescendant={rows.length > 0 ? `${uid}-opt-${active}` : undefined}
                    aria-autocomplete="list"
                    style={{ outline: "none", outlineOffset: 0 }}
                    className={`h-12 flex-1 bg-transparent text-primary placeholder:text-muted outline-none ${
                      canTouch ? "text-base" : "text-sm"
                    }`}
                  />
                  {query ? (
                    <button
                      type="button"
                      onClick={() => {
                        setQuery("");
                        inputRef.current?.focus();
                      }}
                      className="text-[11px] text-muted transition-colors hover:text-primary"
                    >
                      Clear
                    </button>
                  ) : null}
                </div>

                <div
                  ref={listRef}
                  id={`${uid}-list`}
                  role="listbox"
                  aria-label={merged.list}
                  style={{ height: `min(${visibleHeight}px, 55vh)` }}
                  className="overflow-y-auto overscroll-contain p-2 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                >
                  {rows.length === 0 ? (
                    <div className="flex h-full flex-col items-center justify-center gap-3 text-sm text-muted">
                      <span
                        aria-hidden="true"
                        className="flex h-10 w-10 items-center justify-center rounded-full border border-hairline bg-elevated"
                      >
                        <Search className="h-4 w-4" />
                      </span>
                      {emptyMessage}
                    </div>
                  ) : (
                    <LayoutGroup id={`${uid}-${query}`}>
                      <div className="flex flex-col">
                        {grouped.map(([group, list], groupIndex) => (
                          <div key={group} className={groupIndex > 0 ? "mt-2" : ""}>
                            <div
                              aria-hidden="true"
                              className="flex h-[26px] items-end px-3 pb-1 text-[11px] font-medium text-muted"
                            >
                              {group}
                            </div>
                            <div className="flex flex-col">
                              {list.map((it) => {
                                const idx = runningIndex++;
                                const isActive = idx === active;
                                const Icon = it.icon;
                                return (
                                  <button
                                    key={it.id}
                                    ref={(el) => {
                                      if (el) rowRefs.current.set(idx, el);
                                      else rowRefs.current.delete(idx);
                                    }}
                                    type="button"
                                    id={`${uid}-opt-${idx}`}
                                    role="option"
                                    aria-selected={isActive}
                                    aria-setsize={rows.length}
                                    aria-posinset={idx + 1}
                                    data-index={idx}
                                    onMouseEnter={() => moveTo(it.id)}
                                    onClick={() => select(it)}
                                    className={`relative isolate flex h-[38px] w-full items-center gap-3 rounded-lg px-3 text-left text-[13px] transition-colors duration-150 ${
                                      isActive ? "text-primary" : "text-secondary"
                                    }`}
                                  >
                                    {isActive ? (
                                      <motion.span
                                        layoutId="blinkdrop-palette-active"
                                        className="absolute inset-0 z-0 rounded-lg border border-hairline bg-elevated"
                                        transition={reduce ? { duration: 0 } : HIGHLIGHT}
                                      />
                                    ) : null}
                                    {Icon ? (
                                      <Icon
                                        aria-hidden="true"
                                        strokeWidth={1.6}
                                        className={`relative z-10 h-4 w-4 shrink-0 transition-colors duration-150 ${
                                          isActive ? "text-[#10b981]" : "text-muted"
                                        }`}
                                      />
                                    ) : hasIcons ? (
                                      <span className="relative z-10 h-4 w-4 shrink-0" />
                                    ) : null}
                                    <span className="relative z-10 flex-1 truncate">{it.label}</span>
                                    {it.badge ? (
                                      <span className="relative z-10 shrink-0">{it.badge}</span>
                                    ) : null}
                                    {it.hint ? (
                                      <kbd className={`relative z-10 shrink-0 bg-canvas ${KEY}`}>
                                        {it.hint}
                                      </kbd>
                                    ) : null}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        ))}
                      </div>
                    </LayoutGroup>
                  )}
                </div>

                {canTouch && recentItems.length === 0 ? null : (
                  <div className="flex h-10 shrink-0 items-center gap-4 border-t border-hairline bg-canvas/50 px-4 text-[11px] text-muted">
                    {canTouch ? null : (
                      <>
                        <span aria-hidden="true" className="inline-flex items-center gap-1.5">
                          <kbd className={KEY}>↑</kbd>
                          <kbd className={KEY}>↓</kbd>
                          {merged.navigate}
                        </span>
                        <span aria-hidden="true" className="inline-flex items-center gap-1.5">
                          <kbd className={KEY}>↵</kbd>
                          {merged.select}
                        </span>
                      </>
                    )}
                    <span className="ml-auto inline-flex items-center gap-4">
                      {recentItems.length ? (
                        <button
                          type="button"
                          onClick={clearRecent}
                          className="-mx-2 rounded-full px-2 py-1 outline-none transition-colors hover:text-primary focus-visible:ring-2 focus-visible:ring-primary"
                        >
                          {merged.clearRecent}
                        </button>
                      ) : null}
                      {canTouch ? null : (
                        <span aria-hidden="true" className="inline-flex items-center gap-1.5">
                          <kbd className={KEY}>Esc</kbd>
                          {merged.dismiss}
                        </span>
                      )}
                    </span>
                  </div>
                )}
              </motion.div>
            </div>
          )}
        </PresenceGate>
      ) : null}
    </AnimatePresence>,
    document.body,
  );
}
