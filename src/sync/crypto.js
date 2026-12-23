import { xchacha20poly1305 } from "@noble/ciphers/chacha.js";
import { pbkdf2 } from "@noble/hashes/pbkdf2.js";
import { sha256 } from "@noble/hashes/sha2.js";
import { randomBytes } from "../ids.js";

/**
 * Pure-JS, Expo Go SDK 54 & Node compatible E2EE crypto for TEA Time (Option C).
 *
 * Cipher:  XChaCha20-Poly1305 (256-bit key, 192-bit random nonce, AEAD w/ AAD)
 * KDF:     PBKDF2-HMAC-SHA256 (32-byte salt, 100,000 iterations by default)
 * Hash:    SHA-256 (for hashing 6-char join codes before server storage)
 * Zero Buffer / Node built-in / WASM dependencies.
 */

export const CRYPTO_VERSION = 1;
export const CIPHER_ALG = "xchacha20poly1305";
export const KDF_NAME = "pbkdf2-sha256";
export const KDF_ITERATIONS = 100000;
export const SALT_BYTES = 32;
export const NONCE_BYTES = 24;
export const KEY_BYTES = 32;

// 32-char unambiguous alphabet (excludes 0, O, 1, I)
export const JOIN_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const JOIN_CODE_LENGTH = 6;

const utf8Enc = new TextEncoder();
const utf8Dec = new TextDecoder("utf-8", { fatal: true });

/* ---- Pure-JS Base64 (no Buffer required in Hermes) ---- */

const B64_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
const B64_LOOKUP = new Uint8Array(128).fill(255);
for (let i = 0; i < B64_CHARS.length; i++) B64_LOOKUP[B64_CHARS.charCodeAt(i)] = i;

export function bytesToBase64(bytes) {
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let out = "";
  let i = 0;
  for (; i + 2 < arr.length; i += 3) {
    const n = (arr[i] << 16) | (arr[i + 1] << 8) | arr[i + 2];
    out +=
      B64_CHARS[(n >> 18) & 63] +
      B64_CHARS[(n >> 12) & 63] +
      B64_CHARS[(n >> 6) & 63] +
      B64_CHARS[n & 63];
  }
  if (i < arr.length) {
    const n = (arr[i] << 16) | (i + 1 < arr.length ? arr[i + 1] << 8 : 0);
    out += B64_CHARS[(n >> 18) & 63] + B64_CHARS[(n >> 12) & 63];
    out += i + 1 < arr.length ? B64_CHARS[(n >> 6) & 63] : "=";
    out += "=";
  }
  return out;
}

export function base64ToBytes(str) {
  if (typeof str !== "string") throw new Error("Invalid base64 input");
  const clean = str.replace(/\s+/g, "");
  if (clean.length === 0) return new Uint8Array(0);
  if (clean.length % 4 !== 0) throw new Error("Invalid base64 length");
  const pad = clean.endsWith("==") ? 2 : clean.endsWith("=") ? 1 : 0;
  const outLen = (clean.length / 4) * 3 - pad;
  const out = new Uint8Array(outLen);
  let j = 0;
  for (let i = 0; i < clean.length; i += 4) {
    const c0 = clean.charCodeAt(i);
    const c1 = clean.charCodeAt(i + 1);
    const c2 = clean.charCodeAt(i + 2);
    const c3 = clean.charCodeAt(i + 3);
    const v0 = c0 < 128 ? B64_LOOKUP[c0] : 255;
    const v1 = c1 < 128 ? B64_LOOKUP[c1] : 255;
    const v2 = clean[i + 2] === "=" ? 0 : c2 < 128 ? B64_LOOKUP[c2] : 255;
    const v3 = clean[i + 3] === "=" ? 0 : c3 < 128 ? B64_LOOKUP[c3] : 255;
    if (v0 === 255 || v1 === 255 || v2 === 255 || v3 === 255) {
      throw new Error("Invalid base64 character");
    }
    const n = (v0 << 18) | (v1 << 12) | (v2 << 6) | v3;
    if (j < outLen) out[j++] = (n >> 16) & 255;
    if (j < outLen) out[j++] = (n >> 8) & 255;
    if (j < outLen) out[j++] = n & 255;
  }
  return out;
}

export function bytesToHex(bytes) {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

/* ---- Passphrase normalization & KDF ---- */

export function normalizePassphrase(passphrase) {
  if (typeof passphrase !== "string") return "";
  return passphrase.normalize("NFKC").trim();
}

export function generateSalt() {
  return randomBytes(SALT_BYTES);
}

export function generateNonce() {
  return randomBytes(NONCE_BYTES);
}

/**
 * Generates a 6-character unambiguous join code using CSPRNG with rejection sampling.
 */
export function generateJoinCode(length = JOIN_CODE_LENGTH) {
  const n = JOIN_CODE_ALPHABET.length; // 32 (divides 256 evenly, still reject >= limit)
  const limit = 256 - (256 % n);
  let code = "";
  while (code.length < length) {
    const buf = randomBytes(length * 2);
    for (let i = 0; i < buf.length && code.length < length; i++) {
      if (buf[i] < limit) {
        code += JOIN_CODE_ALPHABET[buf[i] % n];
      }
    }
  }
  return code;
}

export function normalizeJoinCode(code) {
  return String(code || "")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .trim();
}

export function hashJoinCode(code) {
  const norm = normalizeJoinCode(code);
  return bytesToHex(sha256(utf8Enc.encode("teatime-join-v1:" + norm)));
}

export function deriveSpaceKey(passphrase, saltBytes, iterations = KDF_ITERATIONS) {
  const norm = normalizePassphrase(passphrase);
  if (norm.length < 8) {
    throw new Error("Passphrase must be at least 8 characters.");
  }
  const salt = typeof saltBytes === "string" ? base64ToBytes(saltBytes) : saltBytes;
  if (!(salt instanceof Uint8Array) || salt.length < 16) {
    throw new Error("Invalid salt length.");
  }
  if (!Number.isInteger(iterations) || iterations < 10000) {
    throw new Error("KDF iteration count too low.");
  }
  return pbkdf2(sha256, utf8Enc.encode(norm), salt, { c: iterations, dkLen: KEY_BYTES });
}

/* ---- AEAD envelope with Associated Data ---- */

export function buildAAD(spaceId, recordType, recordId) {
  if (!spaceId || !recordType || !recordId) {
    throw new Error("AAD requires spaceId, recordType, and recordId.");
  }
  return `${spaceId}|${recordType}|${recordId}`;
}

export function encryptJSON(keyBytes, value, aadString) {
  if (!(keyBytes instanceof Uint8Array) || keyBytes.length !== KEY_BYTES) {
    throw new Error("Encryption key must be 32 bytes.");
  }
  if (typeof aadString !== "string" || !aadString) {
    throw new Error("Associated data (aadString) is required.");
  }
  const nonce = generateNonce();
  const aad = utf8Enc.encode(aadString);
  const pt = utf8Enc.encode(JSON.stringify(value));
  const ct = xchacha20poly1305(keyBytes, nonce, aad).encrypt(pt);
  return {
    v: CRYPTO_VERSION,
    alg: CIPHER_ALG,
    nonce: bytesToBase64(nonce),
    ct: bytesToBase64(ct),
  };
}

export function decryptJSON(keyBytes, envelope, aadString) {
  if (!(keyBytes instanceof Uint8Array) || keyBytes.length !== KEY_BYTES) {
    throw new Error("Decryption key must be 32 bytes.");
  }
  if (!envelope || typeof envelope !== "object" || envelope.v !== CRYPTO_VERSION) {
    throw new Error("Unsupported encryption envelope version.");
  }
  if (envelope.alg !== CIPHER_ALG) {
    throw new Error("Unsupported cipher algorithm.");
  }
  if (typeof aadString !== "string" || !aadString) {
    throw new Error("Associated data (aadString) is required.");
  }
  try {
    const nonce = base64ToBytes(envelope.nonce);
    const ct = base64ToBytes(envelope.ct);
    const aad = utf8Enc.encode(aadString);
    const pt = xchacha20poly1305(keyBytes, nonce, aad).decrypt(ct);
    return JSON.parse(utf8Dec.decode(pt));
  } catch {
    throw new Error("Wrong passphrase or tampered encrypted record.");
  }
}

/* ---- Space key verifier (fails wrong passphrase immediately on join) ---- */

const VERIFIER_SENTINEL = "teatime-space-key-ok-v1";

export function createKeyVerifier(keyBytes, spaceId) {
  return encryptJSON(
    keyBytes,
    { check: VERIFIER_SENTINEL, spaceId },
    buildAAD(spaceId, "verifier", spaceId)
  );
}

export function verifyKey(keyBytes, spaceId, verifierEnvelope) {
  try {
    const out = decryptJSON(keyBytes, verifierEnvelope, buildAAD(spaceId, "verifier", spaceId));
    return !!(out && out.check === VERIFIER_SENTINEL && out.spaceId === spaceId);
  } catch {
    return false;
  }
}
