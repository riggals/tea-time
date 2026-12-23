import AsyncStorage from "@react-native-async-storage/async-storage";
import { createStorage } from "./storageCore.js";

export * from "./storageCore.js";

const defaultStore = createStorage(AsyncStorage);

export const loadAll = () => defaultStore.loadAll();
export const saveAll = (data) => defaultStore.saveAll(data);
export const wipeAll = () => defaultStore.wipeAll();
export const loadDraft = () => defaultStore.loadDraft();
export const saveDraft = (draft) => defaultStore.saveDraft(draft);
export const clearDraft = () => defaultStore.clearDraft();
export const loadPrefs = () => defaultStore.loadPrefs();
export const savePrefs = (prefs) => defaultStore.savePrefs(prefs);
export const loadOutbox = () => defaultStore.loadOutbox();
export const saveOutbox = (items) => defaultStore.saveOutbox(items);
export const getCorruptBackup = (k) => defaultStore.getCorruptBackup(k);
