import { makeId } from "./ids.js";
import { normalizeSession, sharedSessions, soloEntries } from "./domain.js";

export const DATA_KEY = "teatime:v1";
export const DRAFT_KEY = "teatime:draft";
export const OUTBOX_KEY = "teatime:outbox";
export const PREFS_KEY = "teatime:prefs";
export const CORRUPT_PREFIX = "teatime:corrupt:";

export const uid = () => makeId();

export const newPair = (over = {}) => ({
  id: uid(),
  kind: "partner",
  names: { a: "", b: "" },
  cups: { a: "celadon", b: "sage" },
  createdAt: Date.now(),
  updatedAt: Date.now(),
  deletedAt: null,
  ...over,
});

export const EMPTY = { activeId: null, pairs: [], sessions: [], soloNotes: [] };

export function migrate(raw) {
  if (!raw || typeof raw !== "object") return { ...EMPTY };

  let pairs = [];
  let activeId = null;
  let rawSessions = [];
  let rawSolo = Array.isArray(raw.soloNotes) ? raw.soloNotes : [];

  if (Array.isArray(raw.pairs)) {
    pairs = raw.pairs.map((p) => ({
      ...p,
      id: p.id || uid(),
      kind: p.kind || "partner",
      names: { a: p.names?.a || "", b: p.names?.b || "" },
      cups: { a: p.cups?.a || "celadon", b: p.cups?.b || "sage" },
      createdAt: p.createdAt || Date.now(),
      updatedAt: p.updatedAt || p.createdAt || Date.now(),
      deletedAt: p.deletedAt || null,
    }));
    activeId = raw.activeId || (pairs[0] ? pairs[0].id : null);
    rawSessions = Array.isArray(raw.sessions) ? raw.sessions : [];
  } else {
    const hasOld = raw.names || (raw.sessions && raw.sessions.length);
    if (!hasOld) return { ...EMPTY };
    const pair = newPair({
      kind: "partner",
      names: raw.names || { a: "", b: "" },
      cups: raw.cups || { a: "celadon", b: "sage" },
    });
    pairs = [pair];
    activeId = pair.id;
    rawSessions = (Array.isArray(raw.sessions) ? raw.sessions : []).map((s) => ({
      ...s,
      pairId: pair.id,
    }));
  }

  const pairMap = new Map(pairs.map((p) => [p.id, p]));
  const sessions = [];
  const soloNotes = [];

  for (const s of rawSessions) {
    const norm = normalizeSession(s, pairMap.get(s?.pairId) || pairs[0]);
    if (!norm) continue;
    if (norm.isSolo) soloNotes.push(norm);
    else sessions.push(norm);
  }
  for (const n of rawSolo) {
    const norm = normalizeSession({ ...n, mode: "solo", isSolo: true }, pairMap.get(n?.pairId) || pairs[0]);
    if (norm) soloNotes.push(norm);
  }

  return {
    activeId,
    pairs,
    sessions: sessions.sort((a, b) => (b.date || 0) - (a.date || 0)),
    soloNotes: soloNotes.sort((a, b) => (b.date || 0) - (a.date || 0)),
  };
}

export function createStorage(adapter) {
  return {
    async loadAll() {
      let raw = null;
      try {
        raw = await adapter.getItem(DATA_KEY);
      } catch (e) {
        return {
          status: "error",
          error: e?.message || "Could not read saved data from device storage.",
          backupKey: null,
          rawLength: 0,
        };
      }
      if (raw === null || raw === undefined || raw === "") {
        return { status: "ok", data: { ...EMPTY } };
      }
      try {
        const parsed = JSON.parse(raw);
        return { status: "ok", data: migrate(parsed) };
      } catch (e) {
        const backupKey = `${CORRUPT_PREFIX}${Date.now()}`;
        try {
          await adapter.setItem(backupKey, raw);
        } catch {
          // Leave DATA_KEY untouched either way.
        }
        return {
          status: "error",
          error: e?.message || "Saved data could not be parsed.",
          backupKey,
          rawLength: raw.length,
        };
      }
    },

    async saveAll(data) {
      try {
        await adapter.setItem(
          DATA_KEY,
          JSON.stringify({
            schemaVersion: 3,
            activeId: data.activeId ?? null,
            pairs: Array.isArray(data.pairs) ? data.pairs : [],
            sessions: Array.isArray(data.sessions) ? data.sessions : [],
            soloNotes: Array.isArray(data.soloNotes) ? data.soloNotes : [],
          })
        );
        return { ok: true };
      } catch (e) {
        return { ok: false, error: e?.message || "Failed to save data to device storage." };
      }
    },

    async wipeAll() {
      try {
        await adapter.removeItem(DATA_KEY);
        await adapter.removeItem(DRAFT_KEY);
        await adapter.removeItem(OUTBOX_KEY);
        await adapter.removeItem(PREFS_KEY);
        return { ok: true };
      } catch (e) {
        return { ok: false, error: e?.message || "Failed to clear device storage." };
      }
    },

    async loadDraft() {
      try {
        const raw = await adapter.getItem(DRAFT_KEY);
        return raw ? JSON.parse(raw) : null;
      } catch {
        return null;
      }
    },

    async saveDraft(draft) {
      try {
        if (!draft) await adapter.removeItem(DRAFT_KEY);
        else await adapter.setItem(DRAFT_KEY, JSON.stringify({ ...draft, savedAt: Date.now() }));
        return { ok: true };
      } catch (e) {
        return { ok: false, error: e?.message || "Failed to autosave draft." };
      }
    },

    async clearDraft() {
      try {
        await adapter.removeItem(DRAFT_KEY);
        return { ok: true };
      } catch {
        return { ok: false };
      }
    },

    async loadPrefs() {
      try {
        const raw = await adapter.getItem(PREFS_KEY);
        return raw ? JSON.parse(raw) : {};
      } catch {
        return {};
      }
    },

    async savePrefs(prefs) {
      try {
        await adapter.setItem(PREFS_KEY, JSON.stringify(prefs || {}));
        return { ok: true };
      } catch (e) {
        return { ok: false, error: e?.message || "Failed to save preferences." };
      }
    },

    async loadOutbox() {
      try {
        const raw = await adapter.getItem(OUTBOX_KEY);
        const parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    },

    async saveOutbox(items) {
      try {
        await adapter.setItem(OUTBOX_KEY, JSON.stringify(Array.isArray(items) ? items : []));
        return { ok: true };
      } catch {
        return { ok: false };
      }
    },

    async getCorruptBackup(backupKey) {
      if (!backupKey) return null;
      try {
        return await adapter.getItem(backupKey);
      } catch {
        return null;
      }
    },
  };
}

export const sessionsFor = (sessions, pairId) =>
  sharedSessions(sessions).filter((s) => s.pairId === pairId);

export const soloNotesFor = (soloNotes, pairId) =>
  soloEntries(soloNotes).filter((s) => s.pairId === pairId);

export const fmtClock = (s) => {
  const safe = Math.max(0, Math.floor(s || 0));
  return `${String(Math.floor(safe / 60)).padStart(2, "0")}:${String(safe % 60).padStart(2, "0")}`;
};

const weekKey = (ts) => {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
};

export function weeksOf(sessions, now = Date.now()) {
  const list = sharedSessions(sessions);
  if (!list.length) return 0;
  const weeks = new Set(list.map((s) => weekKey(s.date)));
  const cur = new Date(now);
  if (!weeks.has(weekKey(cur.getTime()))) cur.setDate(cur.getDate() - 7);
  let n = 0;
  while (weeks.has(weekKey(cur.getTime()))) {
    n++;
    cur.setDate(cur.getDate() - 7);
  }
  return n;
}

export const daysSince = (ts) => Math.floor((Date.now() - ts) / 86400000);
