import test from "node:test";
import assert from "node:assert/strict";
import {
  createRateLimiter,
  generateShortId,
  isPrivateOrReservedHost,
  isValidShortSlug,
  sanitizeStorageFilename,
  validateShareTargetUrl,
} from "../src/lib/url-security";
import {
  decryptPayload,
  encryptPayload,
  inspectEncryptedHeader,
} from "../src/lib/crypto";

test("generateShortId produces URL-safe slugs of requested length", () => {
  const id = generateShortId(8);
  assert.equal(id.length, 8);
  assert.match(id, /^[A-Za-z0-9]{8}$/);
  assert.notEqual(generateShortId(10), generateShortId(10));
});

test("isValidShortSlug rejects reserved app paths and malformed slugs", () => {
  assert.equal(isValidShortSlug("aB3xY9z"), true);
  assert.equal(isValidShortSlug("note_01-a"), true);
  assert.equal(isValidShortSlug("api"), false);
  assert.equal(isValidShortSlug("code-snippets"), false);
  assert.equal(isValidShortSlug("txt-share"), false);
  assert.equal(isValidShortSlug("open"), false);
  assert.equal(isValidShortSlug("favicon.ico"), false);
  assert.equal(isValidShortSlug("ab"), false);
  assert.equal(isValidShortSlug("../etc"), false);
});

test("isPrivateOrReservedHost blocks loopback, RFC1918, and link-local addresses", () => {
  assert.equal(isPrivateOrReservedHost("127.0.0.1"), true);
  assert.equal(isPrivateOrReservedHost("10.0.0.5"), true);
  assert.equal(isPrivateOrReservedHost("172.16.10.2"), true);
  assert.equal(isPrivateOrReservedHost("192.168.1.20"), true);
  assert.equal(isPrivateOrReservedHost("169.254.169.254"), true);
  assert.equal(isPrivateOrReservedHost("localhost"), true);
  assert.equal(isPrivateOrReservedHost("internal.local"), true);
  assert.equal(isPrivateOrReservedHost("xyz.supabase.co"), false);
});

test("validateShareTargetUrl blocks javascript URIs, open redirects, and SSRF targets", () => {
  const opts = {
    siteOrigin: "https://blinkdrop.app",
    supabaseUrl: "https://proj123.supabase.co",
  };

  assert.equal(validateShareTargetUrl("javascript:alert(1)", opts).ok, false);
  assert.equal(validateShareTargetUrl("https://evil.com/phish", opts).ok, false);
  assert.equal(
    validateShareTargetUrl("https://user:pass@proj123.supabase.co/storage/v1/object/public/files/a.png", opts).ok,
    false
  );
  assert.equal(
    validateShareTargetUrl("http://169.254.169.254/latest/meta-data", opts).ok,
    false
  );

  const storageOk = validateShareTargetUrl(
    "https://proj123.supabase.co/storage/v1/object/public/files/public/demo.png",
    opts
  );
  assert.equal(storageOk.ok, true);

  const openViewerOk = validateShareTargetUrl(
    "/open?src=https%3A%2F%2Fproj123.supabase.co%2Fstorage%2Fv1%2Fobject%2Fpublic%2Ffiles%2Fa.blinkdrop",
    opts
  );
  assert.equal(openViewerOk.ok, true);

  // Same-site paths outside `/open` are rejected as redirect targets
  assert.equal(validateShareTargetUrl("https://blinkdrop.app/txt-share", opts).ok, false);
});

test("sanitizeStorageFilename handles traversal and extensionless filenames safely", () => {
  const normal = sanitizeStorageFilename("../../hello world!.PNG", "abc123");
  assert.match(normal, /^hello-world-abc123-\d{4}-\d{2}-\d{2}\.png$/);

  const noExt = sanitizeStorageFilename("Dockerfile", "xyz789");
  assert.match(noExt, /^Dockerfile-xyz789-\d{4}-\d{2}-\d{2}$/);
});

test("createRateLimiter enforces sliding window limit", () => {
  const limiter = createRateLimiter(2, 60_000);
  assert.equal(limiter.check("1.2.3.4").allowed, true);
  assert.equal(limiter.check("1.2.3.4").allowed, true);
  const third = limiter.check("1.2.3.4");
  assert.equal(third.allowed, false);
  assert.ok(third.retryAfterSeconds >= 1);
  assert.equal(limiter.check("5.6.7.8").allowed, true);
});

test("AES-256-GCM envelope encrypts and decrypts with random URL key and hides metadata", async () => {
  const message = new TextEncoder().encode("top secret payload");
  const { encryptedBytes, shareKey, mode } = await encryptPayload(message, {
    name: "secret-plan.txt",
    type: "text/plain",
  });

  assert.equal(mode, "key");
  assert.ok(shareKey);

  // Plaintext filename and body must not appear unencrypted in the uploaded blob
  const rawAscii = Buffer.from(encryptedBytes).toString("utf8");
  assert.equal(rawAscii.includes("secret-plan.txt"), false);
  assert.equal(rawAscii.includes("top secret payload"), false);

  const header = inspectEncryptedHeader(encryptedBytes);
  assert.equal(header.mode, "key");

  const decrypted = await decryptPayload(encryptedBytes, { key: shareKey });
  assert.equal(decrypted.meta.name, "secret-plan.txt");
  assert.equal(decrypted.meta.type, "text/plain");
  assert.deepEqual(Buffer.from(decrypted.bytes), Buffer.from(message));

  await assert.rejects(
    decryptPayload(encryptedBytes, { key: "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA" })
  );
});

test("AES-256-GCM PBKDF2 passphrase mode encrypts and rejects wrong passphrases", async () => {
  const bytes = new TextEncoder().encode('{"hello":"world"}');
  const { encryptedBytes, shareKey, mode } = await encryptPayload(
    bytes,
    { name: "config.json", type: "application/json" },
    "correct-horse-battery-staple"
  );

  assert.equal(mode, "passphrase");
  assert.equal(shareKey, undefined);

  const ok = await decryptPayload(encryptedBytes, {
    passphrase: "correct-horse-battery-staple",
  });
  assert.equal(ok.meta.name, "config.json");
  assert.equal(new TextDecoder().decode(ok.bytes), '{"hello":"world"}');

  await assert.rejects(
    decryptPayload(encryptedBytes, { passphrase: "wrong-passphrase" })
  );
});
