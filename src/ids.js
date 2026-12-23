/**
 * Cryptographically strong random bytes & UUID v4 generation.
 * Never falls back to Math.random().
 *
 * In Expo / Hermes, index.js imports react-native-get-random-values and also
 * wires expo-crypto's getRandomBytes via configureRandomBytes().
 * In Node 20+, globalThis.crypto.getRandomValues is built in.
 */

let customRandomBytes = null;

export function configureRandomBytes(fn) {
  customRandomBytes = typeof fn === "function" ? fn : null;
}

export function randomBytes(length) {
  if (!Number.isInteger(length) || length <= 0) {
    throw new Error("randomBytes length must be a positive integer");
  }
  const c = globalThis.crypto;
  if (c && typeof c.getRandomValues === "function") {
    const out = new Uint8Array(length);
    c.getRandomValues(out);
    return out;
  }
  if (customRandomBytes) {
    const out = customRandomBytes(length);
    return out instanceof Uint8Array ? out : new Uint8Array(out);
  }
  throw new Error("No cryptographically secure random generator is available.");
}

export function makeId() {
  const c = globalThis.crypto;
  if (c && typeof c.randomUUID === "function") {
    return c.randomUUID();
  }
  const b = randomBytes(16);
  // RFC 4122 version 4
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const hex = Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}
