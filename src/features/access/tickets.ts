import { createHmac, timingSafeEqual } from "node:crypto";

const secret = () => process.env.ACCESS_TOKEN_SECRET || process.env.ROOM_HASH_SECRET || "local-development-only-access-secret";

export function mintAccessTicket(dropId: string, seconds = 300): string {
  const expires = Date.now() + seconds * 1000;
  const payload = `${dropId}.${expires}`;
  const signature = createHmac("sha256", secret()).update(payload).digest("base64url");
  return `${payload}.${signature}`;
}

export function verifyAccessTicket(ticket: string | undefined, dropId: string): boolean {
  if (!ticket) return false;
  const [id, expiry, signature] = ticket.split(".");
  if (id !== dropId || !expiry || !signature || Number(expiry) <= Date.now()) return false;
  const expected = createHmac("sha256", secret()).update(`${id}.${expiry}`).digest("base64url");
  const left = Buffer.from(signature); const right = Buffer.from(expected);
  return left.length === right.length && timingSafeEqual(left, right);
}

export const accessCookieName = (dropId: string) => `blinkdrop_access_${dropId}`;
