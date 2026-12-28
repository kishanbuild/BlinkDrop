import { test } from "vitest";
import assert from "node:assert/strict";
import { createRateLimiter, generateShortId, isPrivateOrReservedHost, isValidShortSlug, sanitizeStorageFilename, validateShareTargetUrl, deriveNetworkRoom, generatePickupCode, sha256Hex, canOpenDrop } from "../src/lib/url-security";
import { decryptPayload, encryptPayload, inspectEncryptedHeader } from "../src/lib/crypto";
import { createStoragePath } from "../src/lib/share";
import { normalizeSignedStorageUrl } from "../src/features/vault/storage";

// The original eight BlinkDrop tests remain intact in behavior.
test("generateShortId produces URL-safe slugs of requested length", () => {
  const id = generateShortId(8);
  assert.equal(id.length, 8); assert.match(id, /^[A-Za-z0-9]{8}$/); assert.notEqual(generateShortId(10), generateShortId(10));
});
test("isValidShortSlug rejects reserved app paths and malformed slugs", () => {
  assert.equal(isValidShortSlug("aB3xY9z"), true); assert.equal(isValidShortSlug("note_01-a"), true);
  for (const slug of ["api", "code-snippets", "txt-share", "open", "favicon.ico", "ab", "../etc"]) assert.equal(isValidShortSlug(slug), false);
});
test("isPrivateOrReservedHost blocks loopback, RFC1918, and link-local addresses", () => {
  for (const host of ["127.0.0.1", "10.0.0.5", "172.16.10.2", "192.168.1.20", "169.254.169.254", "localhost", "internal.local"]) assert.equal(isPrivateOrReservedHost(host), true);
  assert.equal(isPrivateOrReservedHost("xyz.supabase.co"), false);
});
test("validateShareTargetUrl blocks javascript URIs, open redirects, and SSRF targets", () => {
  const opts = { siteOrigin: "https://blinkdrop.app", supabaseUrl: "https://proj123.supabase.co" };
  assert.equal(validateShareTargetUrl("javascript:alert(1)", opts).ok, false);
  assert.equal(validateShareTargetUrl("https://evil.com/phish", opts).ok, false);
  assert.equal(validateShareTargetUrl("https://user:pass@proj123.supabase.co/storage/v1/object/public/files/a.png", opts).ok, false);
  assert.equal(validateShareTargetUrl("http://169.254.169.254/latest/meta-data", opts).ok, false);
  assert.equal(validateShareTargetUrl("https://proj123.supabase.co/storage/v1/object/public/files/public/demo.png", opts).ok, true);
  assert.equal(validateShareTargetUrl("/open?src=https%3A%2F%2Fproj123.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Ffiles%2Fa.blinkdrop", opts).ok, true);
  assert.equal(validateShareTargetUrl("https://blinkdrop.app/txt-share", opts).ok, false);
});
test("sanitizeStorageFilename handles traversal and extensionless filenames safely", () => {
  assert.match(sanitizeStorageFilename("../../hello world!.PNG", "abc123"), /^hello-world-abc123-\d{4}-\d{2}-\d{2}\.png$/);
  assert.match(sanitizeStorageFilename("Dockerfile", "xyz789"), /^Dockerfile-xyz789-\d{4}-\d{2}-\d{2}$/);
});
test("createRateLimiter enforces sliding window limit", () => {
  const limiter = createRateLimiter(2, 60_000);
  assert.equal(limiter.check("1.2.3.4").allowed, true); assert.equal(limiter.check("1.2.3.4").allowed, true);
  const third = limiter.check("1.2.3.4"); assert.equal(third.allowed, false); assert.ok(third.retryAfterSeconds >= 1); assert.equal(limiter.check("5.6.7.8").allowed, true);
});
test("AES-256-GCM envelope encrypts and decrypts with random URL key and hides metadata", async () => {
  const message = new TextEncoder().encode("top secret payload");
  const { encryptedBytes, shareKey, mode } = await encryptPayload(message, { name: "secret-plan.txt", type: "text/plain" });
  assert.equal(mode, "key"); assert.ok(shareKey);
  const rawAscii = Buffer.from(encryptedBytes).toString("utf8"); assert.equal(rawAscii.includes("secret-plan.txt"), false); assert.equal(rawAscii.includes("top secret payload"), false);
  assert.equal(inspectEncryptedHeader(encryptedBytes).mode, "key");
  const decrypted = await decryptPayload(encryptedBytes, { key: shareKey }); assert.equal(decrypted.meta.name, "secret-plan.txt"); assert.deepEqual(Buffer.from(decrypted.bytes), Buffer.from(message));
  await assert.rejects(decryptPayload(encryptedBytes, { key: "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA" }));
});
test("AES-256-GCM PBKDF2 passphrase mode encrypts and rejects wrong passphrases", async () => {
  const bytes = new TextEncoder().encode('{"hello":"world"}');
  const { encryptedBytes, shareKey, mode } = await encryptPayload(bytes, { name: "config.json", type: "application/json" }, "correct-horse-battery-staple");
  assert.equal(mode, "passphrase"); assert.equal(shareKey, undefined);
  const ok = await decryptPayload(encryptedBytes, { passphrase: "correct-horse-battery-staple" }); assert.equal(ok.meta.name, "config.json"); assert.equal(new TextDecoder().decode(ok.bytes), '{"hello":"world"}');
  await assert.rejects(decryptPayload(encryptedBytes, { passphrase: "wrong-passphrase" }));
});

// Rebuild regression and policy coverage.
test("encrypted storage paths never contain plaintext filenames", () => {
  const path = createStoragePath("payroll-2026-secret.xlsx", true);
  assert.match(path, /^public\/[A-Za-z0-9]{16}\.blinkdrop$/); assert.equal(path.includes("payroll"), false); assert.equal(path.includes("secret"), false);
  assert.ok(createStoragePath("photo.jpg", false).includes("photo"));
});
test("expiry, burn and revocation decisions are enforced", () => {
  const future = new Date(Date.now() + 60_000).toISOString();
  assert.equal(canOpenDrop({ expiresAt: future, maxOpens: 1, openCount: 0 }), true);
  assert.equal(canOpenDrop({ expiresAt: future, maxOpens: 1, openCount: 1 }), false);
  assert.equal(canOpenDrop({ expiresAt: new Date(Date.now() - 1).toISOString(), maxOpens: null, openCount: 0 }), false);
  assert.equal(canOpenDrop({ expiresAt: future, maxOpens: null, openCount: 0, revokedAt: new Date().toISOString() }), false);
});
test("pickup codes are six digits and revoke hashes are deterministic SHA-256", async () => {
  assert.match(generatePickupCode(), /^\d{6}$/);
  assert.equal(await sha256Hex("blinkdrop"), await sha256Hex("blinkdrop"));
  assert.equal((await sha256Hex("blinkdrop")).length, 64); assert.notEqual(await sha256Hex("one"), await sha256Hex("two"));
});
test("network room derivation normalizes IPv4 and IPv6 /64 subnets without exposing IPs", async () => {
  const secret = "test-secret";
  const room = await deriveNetworkRoom("::FFFF:192.168.1.8", secret);
  assert.equal(room, await deriveNetworkRoom("192.168.1.8", secret));
  assert.match(room, /^lan_[a-f0-9]{24}$/);
  assert.equal(room.includes("192.168"), false);
  assert.notEqual(room, await deriveNetworkRoom("192.168.1.9", secret));
  // Devices sharing an IPv6 /64 home Wi-Fi prefix with different privacy host suffixes match.
  const v6a = await deriveNetworkRoom("2401:4900:1c2a:8f10:12ab:34cd:56ef:7890", secret);
  const v6b = await deriveNetworkRoom("2401:4900:1c2a:8f10::42", secret);
  const v6Other = await deriveNetworkRoom("2401:4900:1c2a:8f11::42", secret);
  assert.equal(v6a, v6b);
  assert.notEqual(v6a, v6Other);
});

test("normalizeSignedStorageUrl preserves /storage/v1 prefix for Supabase signed paths", () => {
  const base = "https://proj.supabase.co";
  assert.equal(
    normalizeSignedStorageUrl("/object/sign/files/public/abc.blinkdrop?token=xyz", base),
    "https://proj.supabase.co/storage/v1/object/sign/files/public/abc.blinkdrop?token=xyz",
  );
  assert.equal(
    normalizeSignedStorageUrl("/storage/v1/object/sign/files/public/abc.blinkdrop?token=xyz", base),
    "https://proj.supabase.co/storage/v1/object/sign/files/public/abc.blinkdrop?token=xyz",
  );
  assert.equal(
    normalizeSignedStorageUrl("https://proj.supabase.co/storage/v1/object/sign/files/a?token=1", base),
    "https://proj.supabase.co/storage/v1/object/sign/files/a?token=1",
  );
});
