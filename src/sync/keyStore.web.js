import { bytesToBase64, base64ToBytes } from "./crypto.js";
export { createMemoryKeyStore } from "./memoryKeyStore.js";

/**
 * Web keystore adapter (selected automatically by Metro on web instead of expo-secure-store).
 *
 * Security note:
 *   Browsers do NOT expose iOS Keychain / Android Keystore. When IndexedDB and
 *   WebCrypto subtle are available, this adapter generates a NON-EXTRACTABLE
 *   AES-GCM-256 wrapping key in IndexedDB and stores encrypted space keys alongside it.
 *   If IndexedDB or crypto.subtle is unavailable (e.g., restricted browsing contexts),
 *   it falls back cleanly to localStorage.
 *
 *   Unlinking a relationship or deleting all data removes keys from browser storage.
 */

const DB_NAME = "teatime-keystore-v1";
const STORE_WRAP = "wrap_keys";
const STORE_KEYS = "space_keys";
const STORE_LINKS = "space_links";
const WRAP_ID = "master-wrap-key-v1";

const LS_KEY_PREFIX = "teatime_space_key_";
const LS_LINK_PREFIX = "teatime_space_link_";

const safeId = (id) => String(id || "").replace(/[^a-zA-Z0-9._-]/g, "_");

function canUseWrappedIdb() {
  return (
    typeof indexedDB !== "undefined" &&
    typeof globalThis.crypto !== "undefined" &&
    typeof globalThis.crypto.subtle !== "undefined"
  );
}

let dbPromise = null;

function openDb() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_WRAP)) db.createObjectStore(STORE_WRAP);
      if (!db.objectStoreNames.contains(STORE_KEYS)) db.createObjectStore(STORE_KEYS);
      if (!db.objectStoreNames.contains(STORE_LINKS)) db.createObjectStore(STORE_LINKS);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error("IndexedDB unavailable"));
  });
  return dbPromise;
}

function idbGet(db, storeName, key) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, "readonly");
    const req = tx.objectStore(storeName).get(key);
    req.onsuccess = () => resolve(req.result ?? null);
    req.onerror = () => reject(req.error);
  });
}

function idbPut(db, storeName, key, val) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, "readwrite");
    tx.objectStore(storeName).put(val, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

function idbDelete(db, storeName, key) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, "readwrite");
    tx.objectStore(storeName).delete(key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function getOrCreateWrapKey(db) {
  const existing = await idbGet(db, STORE_WRAP, WRAP_ID);
  if (existing) return existing;
  // Non-extractable key: JS can encrypt/decrypt with it but never export raw bytes.
  const wrapKey = await globalThis.crypto.subtle.generateKey(
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
  await idbPut(db, STORE_WRAP, WRAP_ID, wrapKey);
  return wrapKey;
}

export function createSecureKeyStore() {
  return {
    isBrowserKeyStore: true,

    async setSpaceKey(pairId, keyBytes) {
      const k = safeId(pairId);
      if (canUseWrappedIdb()) {
        try {
          const db = await openDb();
          const wrapKey = await getOrCreateWrapKey(db);
          const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
          const ct = await globalThis.crypto.subtle.encrypt(
            { name: "AES-GCM", iv },
            wrapKey,
            keyBytes
          );
          await idbPut(db, STORE_KEYS, k, {
            v: 1,
            iv: bytesToBase64(iv),
            ct: bytesToBase64(new Uint8Array(ct)),
          });
          return;
        } catch {
          // Fall back to localStorage cleanly
        }
      }
      if (typeof localStorage !== "undefined") {
        localStorage.setItem(LS_KEY_PREFIX + k, bytesToBase64(keyBytes));
      }
    },

    async getSpaceKey(pairId) {
      const k = safeId(pairId);
      if (canUseWrappedIdb()) {
        try {
          const db = await openDb();
          const rec = await idbGet(db, STORE_KEYS, k);
          if (rec && rec.iv && rec.ct) {
            const wrapKey = await idbGet(db, STORE_WRAP, WRAP_ID);
            if (!wrapKey) return null;
            const pt = await globalThis.crypto.subtle.decrypt(
              { name: "AES-GCM", iv: base64ToBytes(rec.iv) },
              wrapKey,
              base64ToBytes(rec.ct)
            );
            return new Uint8Array(pt);
          }
        } catch {
          // Fall through to localStorage fallback
        }
      }
      if (typeof localStorage !== "undefined") {
        const b64 = localStorage.getItem(LS_KEY_PREFIX + k);
        return b64 ? base64ToBytes(b64) : null;
      }
      return null;
    },

    async removeSpaceKey(pairId) {
      const k = safeId(pairId);
      if (canUseWrappedIdb()) {
        try {
          const db = await openDb();
          await idbDelete(db, STORE_KEYS, k);
        } catch {
          // ignore
        }
      }
      if (typeof localStorage !== "undefined") {
        localStorage.removeItem(LS_KEY_PREFIX + k);
      }
    },

    async setSpaceLink(pairId, linkMeta) {
      const k = safeId(pairId);
      if (canUseWrappedIdb()) {
        try {
          const db = await openDb();
          await idbPut(db, STORE_LINKS, k, JSON.stringify(linkMeta));
          return;
        } catch {
          // ignore
        }
      }
      if (typeof localStorage !== "undefined") {
        localStorage.setItem(LS_LINK_PREFIX + k, JSON.stringify(linkMeta));
      }
    },

    async getSpaceLink(pairId) {
      const k = safeId(pairId);
      if (canUseWrappedIdb()) {
        try {
          const db = await openDb();
          const raw = await idbGet(db, STORE_LINKS, k);
          if (raw) return JSON.parse(raw);
        } catch {
          // ignore
        }
      }
      if (typeof localStorage !== "undefined") {
        const raw = localStorage.getItem(LS_LINK_PREFIX + k);
        return raw ? JSON.parse(raw) : null;
      }
      return null;
    },

    async removeSpaceLink(pairId) {
      const k = safeId(pairId);
      if (canUseWrappedIdb()) {
        try {
          const db = await openDb();
          await idbDelete(db, STORE_LINKS, k);
        } catch {
          // ignore
        }
      }
      if (typeof localStorage !== "undefined") {
        localStorage.removeItem(LS_LINK_PREFIX + k);
      }
    },
  };
}
