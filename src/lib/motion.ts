export const EASE_OUT = [0.16, 1, 0.3, 1] as const;
export const EASE_OUT_EXPO = EASE_OUT;
export const EASE_IN = [0.55, 0, 1, 0.45] as const;
export const EASE_IN_OUT = [0.77, 0, 0.175, 1] as const;
export const EASE_DRAWER = [0.32, 0.72, 0, 1] as const;
export const EASE_OUT_CSS = "cubic-bezier(0.16, 1, 0.3, 1)";

export const SPRING_SNAPPY = {
  type: "spring",
  stiffness: 480,
  damping: 36,
  mass: 0.7,
} as const;

export const SPRING_SMOOTH = {
  type: "spring",
  stiffness: 300,
  damping: 32,
  mass: 0.9,
} as const;

export const SPRING_DETENT = {
  type: "spring",
  stiffness: 600,
  damping: 28,
  mass: 0.6,
} as const;

export const SPRING_PRESS = {
  type: "spring",
  stiffness: 500,
  damping: 30,
  mass: 0.6,
} as const;

export const SPRING_BOUNCE = {
  type: "spring",
  stiffness: 480,
  damping: 24,
  mass: 0.7,
} as const;

export const SPRING_SWAP = {
  type: "spring",
  stiffness: 460,
  damping: 30,
  mass: 0.55,
} as const;

export const SPRING_PANEL = {
  type: "spring",
  stiffness: 420,
  damping: 40,
  mass: 0.5,
} as const;

export const SPRING_LAYOUT = {
  type: "spring",
  stiffness: 360,
  damping: 32,
  mass: 0.6,
} as const;

export const SPRING_MOUSE = {
  stiffness: 200,
  damping: 15,
  mass: 0.3,
} as const;

export const SPRING_GLIDE = {
  stiffness: 700,
  damping: 50,
  mass: 0.5,
} as const;

export const SPRING_MORPH = {
  type: "spring",
  duration: 0.5,
  bounce: 0.22,
} as const;

export function triggerHaptic(kind: "light" | "success" | "error"): void {
  if (typeof navigator === "undefined" || !("vibrate" in navigator)) return;
  navigator.vibrate(
    kind === "light" ? 8 : kind === "success" ? [10, 35, 14] : [20, 30, 20],
  );
}
