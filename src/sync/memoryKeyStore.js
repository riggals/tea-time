import { bytesToBase64, base64ToBytes } from "./crypto.js";

/** In-memory keystore for Node tests. */
export function createMemoryKeyStore() {
  const keys = new Map();
  const links = new Map();
  return {
    async setSpaceKey(pairId, keyBytes) {
      keys.set(pairId, bytesToBase64(keyBytes));
    },
    async getSpaceKey(pairId) {
      const b64 = keys.get(pairId);
      return b64 ? base64ToBytes(b64) : null;
    },
    async removeSpaceKey(pairId) {
      keys.delete(pairId);
    },
    async setSpaceLink(pairId, linkMeta) {
      links.set(pairId, linkMeta);
    },
    async getSpaceLink(pairId) {
      return links.get(pairId) || null;
    },
    async removeSpaceLink(pairId) {
      links.delete(pairId);
    },
  };
}
