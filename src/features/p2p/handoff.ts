"use client";
let pendingHandoff: File[] = [];
export function setNearbyHandoff(files: File[]): void { pendingHandoff = files; }
export function takeNearbyHandoff(): File[] { const files = pendingHandoff; pendingHandoff = []; return files; }
