export const SPRING_SNAPPY = { type: "spring", stiffness: 480, damping: 36, mass: 0.7 } as const;
export const SPRING_SMOOTH = { type: "spring", stiffness: 300, damping: 32, mass: 0.9 } as const;
export const SPRING_DETENT = { type: "spring", stiffness: 600, damping: 28, mass: 0.6 } as const;
export const EASE_OUT_EXPO = [0.16, 1, 0.3, 1] as const;

export function triggerHaptic(kind: "light" | "success" | "error"): void {
  if (typeof navigator === "undefined" || !("vibrate" in navigator)) return;
  navigator.vibrate(kind === "light" ? 8 : kind === "success" ? [10, 35, 14] : [20, 30, 20]);
}
