"use client";
import { useEffect, useState } from "react";
const glyphs = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789abcdefghjkmnpqrstuvwxyz";
export function useCipherText(value: string, duration = 140): string {
  const [output, setOutput] = useState(value);
  useEffect(() => {
    const start = performance.now(); let frame = 0;
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration); const resolved = Math.floor(value.length * progress);
      setOutput(value.split("").map((character, index) => index < resolved || character === "." || character === "/" ? character : glyphs[Math.floor(Math.random() * glyphs.length)]).join(""));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick); return () => cancelAnimationFrame(frame);
  }, [value, duration]);
  return output;
}
