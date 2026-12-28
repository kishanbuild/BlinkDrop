export const homeFaqs = [
  [
    "Is BlinkDrop really an AirDrop alternative for Windows and Android?",
    "Yes. Nearby uses WebRTC in modern browsers on iPhone, Android, Windows, macOS and Linux, so devices do not need the same operating system. Both devices open BlinkDrop and pair on the same network or with a six-digit room code.",
  ],
  [
    "Does BlinkDrop upload Nearby transfers?",
    "No. Nearby file bytes travel over a DTLS-encrypted WebRTC DataChannel. Signaling only exchanges peer presence, session descriptions and ICE candidates. A TURN relay, if configured and required, forwards encrypted transport packets but is not cloud file storage.",
  ],
  [
    "What can the server see for an encrypted Global Link?",
    "For #k= drops, it sees ciphertext, an opaque object key, size, timestamps and access metadata. It does not receive the URL fragment, plaintext filename, MIME type, payload or AES key. Network operators can still observe ordinary connection metadata.",
  ],
  [
    "Are passphrase drops zero knowledge too?",
    "The passphrase and derived key stay local and the uploaded object remains encrypted. However, a weak passphrase can be guessed offline from captured ciphertext. Use a long, unique passphrase; the fragment-key mode avoids this human-secret tradeoff.",
  ],
  [
    "What happens when a link expires or burns?",
    "The server atomically checks expiry, revocation and open count before releasing the encrypted object. Burn-after-view permits one successful content claim. Expired objects are eligible for scheduled cleanup; keys are never recoverable by BlinkDrop.",
  ],
  [
    "Can I decrypt without an internet connection?",
    "Yes. Save a .blinkdrop file, open /open while the offline shell is available, and drop the local file. Decryption, key parsing and preview run locally. A remote src URL naturally requires connectivity unless its ciphertext is already available.",
  ],
] as const;
