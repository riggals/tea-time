import * as SecureStore from "expo-secure-store";
import { bytesToBase64, base64ToBytes } from "./crypto.js";
export { createMemoryKeyStore } from "./memoryKeyStore.js";

const KEY_PREFIX = "teatime_space_key_";
const LINK_PREFIX = "teatime_space_link_";

const safeName = (prefix, id) =>
  prefix + String(id || "").replace(/[^a-zA-Z0-9._-]/g, "_");

export function createSecureKeyStore() {
  return {
    async setSpaceKey(pairId, keyBytes) {
      await SecureStore.setItemAsync(safeName(KEY_PREFIX, pairId), bytesToBase64(keyBytes));
    },
    async getSpaceKey(pairId) {
      const b64 = await SecureStore.getItemAsync(safeName(KEY_PREFIX, pairId));
      return b64 ? base64ToBytes(b64) : null;
    },
    async removeSpaceKey(pairId) {
      await SecureStore.deleteItemAsync(safeName(KEY_PREFIX, pairId));
    },
    async setSpaceLink(pairId, linkMeta) {
      await SecureStore.setItemAsync(safeName(LINK_PREFIX, pairId), JSON.stringify(linkMeta));
    },
    async getSpaceLink(pairId) {
      const raw = await SecureStore.getItemAsync(safeName(LINK_PREFIX, pairId));
      return raw ? JSON.parse(raw) : null;
    },
    async removeSpaceLink(pairId) {
      await SecureStore.deleteItemAsync(safeName(LINK_PREFIX, pairId));
    },
  };
}
