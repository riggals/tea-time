import { makeId } from "./ids.js";

/**
 * Pure domain logic shared by screens, storage, sync, and automated tests.
 * Zero React Native imports so it runs directly under node --test.
 */

export const BACKUP_FORMAT = "teatime-backup";
export const BACKUP_VERSION = 2;

export function isSoloSession(s) {
  return !!(s && (s.isSolo === true || s.mode === "solo"));
}

export function isDeleted(rec) {
  return !!(rec && rec.deletedAt);
}

export function activePairs(pairs) {
  return (Array.isArray(pairs) ? pairs : []).filter((p) => p && !isDeleted(p));
}

export function sharedSessions(sessions) {
  return (Array.isArray(sessions) ? sessions : []).filter(
    (s) => s && !isDeleted(s) && !isSoloSession(s)
  );
}

export function soloEntries(list) {
  return (Array.isArray(list) ? list : []).filter((s) => s && !isDeleted(s));
}

/**
 * Dynamic speaker name resolution.
 * Prefers current pair names so renaming updates historical sessions/promises
 * everywhere, falling back gracefully to session snapshot and generic labels.
 */
export function resolveName(side, pairNames, sessionNames) {
  const key = side === "b" ? "b" : "a";
  const fallback = key === "a" ? "Partner A" : "Partner B";
  const fromPair = pairNames && typeof pairNames[key] === "string" ? pairNames[key].trim() : "";
  if (fromPair) return fromPair;
  const fromSession =
    sessionNames && typeof sessionNames[key] === "string" ? sessionNames[key].trim() : "";
  if (fromSession) return fromSession;
  return fallback;
}

/**
 * Infer vow side ('a' | 'b') for legacy promises that baked a display name string.
 */
export function inferVowSide(vow, pairNames, sessionNames) {
  if (vow && (vow.whoSide === "a" || vow.whoSide === "b")) return vow.whoSide;
  const raw = vow && typeof vow.who === "string" ? vow.who.trim().toLowerCase() : "";
  if (!raw) return null;
  const candidates = [
    ["a", pairNames?.a],
    ["b", pairNames?.b],
    ["a", sessionNames?.a],
    ["b", sessionNames?.b],
  ];
  for (const [side, nm] of candidates) {
    if (typeof nm === "string" && nm.trim() && nm.trim().toLowerCase() === raw) return side;
  }
  if (raw === "partner a" || raw === "a") return "a";
  if (raw === "partner b" || raw === "b") return "b";
  return null;
}

export function resolveVowWho(vow, pairNames, sessionNames) {
  if (vow && (vow.whoSide === "a" || vow.whoSide === "b")) {
    return resolveName(vow.whoSide, pairNames, sessionNames);
  }
  const inferred = inferVowSide(vow, pairNames, sessionNames);
  if (inferred) return resolveName(inferred, pairNames, sessionNames);
  const raw = vow && typeof vow.who === "string" ? vow.who.trim() : "";
  return raw || "Partner";
}

export function normalizeTurn(t, fallbackWho = "a") {
  const safe = t && typeof t === "object" ? t : {};
  return {
    who: safe.who === "b" ? "b" : safe.who === "a" ? "a" : fallbackWho,
    thoughts: typeof safe.thoughts === "string" ? safe.thoughts : "",
    feelings: Array.isArray(safe.feelings)
      ? safe.feelings.filter((f) => typeof f === "string" && f.trim())
      : [],
    ask: typeof safe.ask === "string" ? safe.ask : "",
    offer: typeof safe.offer === "string" ? safe.offer : "",
    mirror: typeof safe.mirror === "string" ? safe.mirror : "",
    withYou: typeof safe.withYou === "string" ? safe.withYou : "",
    landed: typeof safe.landed === "boolean" ? safe.landed : null,
  };
}

export function normalizeVow(v, pairNames, sessionNames, fallbackTs) {
  const safe = v && typeof v === "object" ? v : {};
  const whoSide = inferVowSide(safe, pairNames, sessionNames) || "a";
  return {
    id: typeof safe.id === "string" && safe.id ? safe.id : makeId(),
    whoSide,
    // Keep legacy text only as fallback for unrecognized custom legacy labels;
    // primary display always resolves whoSide against current pair names.
    done: !!safe.done,
    text: typeof safe.text === "string" ? safe.text : "",
    updatedAt: typeof safe.updatedAt === "number" ? safe.updatedAt : fallbackTs,
    deletedAt: typeof safe.deletedAt === "number" ? safe.deletedAt : null,
  };
}

export function normalizeSession(s, pair) {
  if (!s || typeof s !== "object") return null;
  const date = typeof s.date === "number" && Number.isFinite(s.date) ? s.date : Date.now();
  const updatedAt = typeof s.updatedAt === "number" && Number.isFinite(s.updatedAt) ? s.updatedAt : date;
  const solo = isSoloSession(s);
  const rawNames = s.names && typeof s.names === "object" ? s.names : {};
  const names = {
    a: typeof rawNames.a === "string" ? rawNames.a : "",
    b: typeof rawNames.b === "string" ? rawNames.b : "",
  };
  const turns = Array.isArray(s.turns)
    ? s.turns.map((t, i) => normalizeTurn(t, i === 0 ? "a" : "b"))
    : [];
  const rawClose = s.close && typeof s.close === "object" ? s.close : {};
  const close = solo
    ? {
        vowA: "",
        vowB: "",
        thanksA: "",
        thanksB: "",
      }
    : {
        vowA: typeof rawClose.vowA === "string" ? rawClose.vowA : "",
        vowB: typeof rawClose.vowB === "string" ? rawClose.vowB : "",
        thanksA: typeof rawClose.thanksA === "string" ? rawClose.thanksA : "",
        thanksB: typeof rawClose.thanksB === "string" ? rawClose.thanksB : "",
      };
  // Legacy solo prep mistakenly stored headline in close.vowA — rescue it cleanly.
  const headline = solo
    ? (typeof s.headline === "string" && s.headline.trim()
        ? s.headline.trim()
        : typeof rawClose.vowA === "string"
        ? rawClose.vowA.trim()
        : "")
    : "";

  const vows = solo
    ? []
    : (Array.isArray(s.vows) ? s.vows : []).map((v) =>
        normalizeVow(v, pair?.names, names, updatedAt)
      );

  return {
    id: typeof s.id === "string" && s.id ? s.id : makeId(),
    pairId: typeof s.pairId === "string" && s.pairId ? s.pairId : pair?.id || null,
    date,
    topic: typeof s.topic === "string" ? s.topic : "",
    mode: solo ? "solo" : "duo",
    isSolo: solo,
    authorSide: solo && (s.authorSide === "a" || s.authorSide === "b") ? s.authorSide : null,
    names,
    turns,
    close,
    vows,
    manual: !!s.manual,
    feelings: !solo && Array.isArray(s.feelings)
      ? s.feelings.filter((f) => typeof f === "string" && f.trim()).map((f) => f.trim())
      : [],
    note: !solo && typeof s.note === "string" ? s.note : "",
    headline,
    fromSoloId: typeof s.fromSoloId === "string" ? s.fromSoloId : null,
    minutes:
      typeof s.minutes === "number" && Number.isFinite(s.minutes) && s.minutes >= 0
        ? s.minutes
        : s.manual
        ? 0
        : 1,
    updatedAt,
    deletedAt: typeof s.deletedAt === "number" ? s.deletedAt : null,
  };
}

/**
 * ALL open promises across ALL shared (non-solo, non-deleted) sessions.
 * Fixes the v0 bug where Home/Recap only scanned sessions.slice(0, 4).
 */
export function openVowsFor(sessions, pairNames) {
  return sharedSessions(sessions).flatMap((s) =>
    (Array.isArray(s.vows) ? s.vows : [])
      .filter((v) => v && !isDeleted(v) && !v.done)
      .map((v) => ({
        ...v,
        sid: s.id,
        sessionDate: s.date,
        sessionTopic: s.topic,
        displayWho: resolveVowWho(v, pairNames, s.names),
      }))
  );
}

/**
 * Kept promises across ALL shared sessions (so users can undo a check-off).
 */
export function keptVowsFor(sessions, pairNames) {
  return sharedSessions(sessions).flatMap((s) =>
    (Array.isArray(s.vows) ? s.vows : [])
      .filter((v) => v && !isDeleted(v) && v.done)
      .map((v) => ({
        ...v,
        sid: s.id,
        sessionDate: s.date,
        sessionTopic: s.topic,
        displayWho: resolveVowWho(v, pairNames, s.names),
      }))
  );
}

/**
 * Build a duo session draft from a saved solo prep note.
 * Keeps the solo note untouched and private; never leaks into vowA.
 */
export function draftFromSolo(solo, targetSide = "a") {
  if (!solo) return null;
  const side = targetSide === "b" ? "b" : "a";
  const other = side === "a" ? "b" : "a";
  const srcTurn = Array.isArray(solo.turns) && solo.turns[0] ? solo.turns[0] : {};
  const thoughtParts = [srcTurn.thoughts?.trim(), solo.headline?.trim()]
    .filter(Boolean)
    .filter((v, i, arr) => arr.indexOf(v) === i);
  const prefilled = {
    who: side,
    thoughts: thoughtParts.join("\n\n"),
    feelings: Array.isArray(srcTurn.feelings) ? [...srcTurn.feelings].slice(0, 4) : [],
    ask: typeof srcTurn.ask === "string" ? srcTurn.ask : "",
    offer: typeof srcTurn.offer === "string" ? srcTurn.offer : "",
    mirror: "",
    withYou: "",
    landed: null,
  };
  const blank = {
    who: other,
    thoughts: "",
    feelings: [],
    ask: "",
    offer: "",
    mirror: "",
    withYou: "",
    landed: null,
  };
  return {
    mode: "duo",
    stage: "topic",
    topic: solo.topic || "",
    custom: solo.topic || "",
    turnIdx: 0,
    turns: side === "a" ? [prefilled, blank] : [blank, prefilled],
    phase: "T",
    close: { vowA: "", vowB: "", thanksA: "", thanksB: "" },
    soloHeadline: "",
    authorSide: null,
    fromSoloId: solo.id || null,
    timer: createTimer(),
  };
}

/* ---- Full-session timer (survives speaker swaps & close & background) ---- */

export function createTimer(now = Date.now()) {
  return { accumulatedMs: 0, startedAt: null, lastTickAt: now };
}

export function startTimer(timer, now = Date.now()) {
  if (!timer) return { accumulatedMs: 0, startedAt: now, lastTickAt: now };
  if (timer.startedAt !== null) return timer;
  return { ...timer, startedAt: now, lastTickAt: now };
}

export function pauseTimer(timer, now = Date.now()) {
  if (!timer) return createTimer(now);
  if (timer.startedAt === null) return timer;
  const delta = Math.max(0, now - timer.startedAt);
  return { accumulatedMs: (timer.accumulatedMs || 0) + delta, startedAt: null, lastTickAt: now };
}

export function elapsedSeconds(timer, now = Date.now()) {
  if (!timer) return 0;
  const runningMs = timer.startedAt !== null ? Math.max(0, now - timer.startedAt) : 0;
  return Math.floor(((timer.accumulatedMs || 0) + runningMs) / 1000);
}

/* ---- JSON Backup export / validation / merge ---- */

export function prepareExportData(state, now = Date.now()) {
  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: now,
    warning:
      "This TEA Time backup is UNENCRYPTED plain JSON. Store it somewhere private and delete copies you no longer need.",
    activeId: state.activeId || null,
    pairs: Array.isArray(state.pairs) ? state.pairs : [],
    sessions: Array.isArray(state.sessions) ? state.sessions : [],
    soloNotes: Array.isArray(state.soloNotes) ? state.soloNotes : [],
  };
}

export function validateBackup(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { ok: false, error: "This file doesn't look like a TEA Time backup object." };
  }
  const hasKnownFormat = raw.format === BACKUP_FORMAT;
  const hasLegacyShape =
    !raw.format && (Array.isArray(raw.pairs) || Array.isArray(raw.sessions));
  if (!hasKnownFormat && !hasLegacyShape) {
    return { ok: false, error: "Unrecognized backup format. Choose a JSON file exported from TEA Time." };
  }
  if (raw.pairs !== undefined && !Array.isArray(raw.pairs)) {
    return { ok: false, error: "Backup 'pairs' field is invalid." };
  }
  if (raw.sessions !== undefined && !Array.isArray(raw.sessions)) {
    return { ok: false, error: "Backup 'sessions' field is invalid." };
  }
  if (raw.soloNotes !== undefined && !Array.isArray(raw.soloNotes)) {
    return { ok: false, error: "Backup 'soloNotes' field is invalid." };
  }
  const pairs = (raw.pairs || []).filter((p) => p && typeof p === "object" && typeof p.id === "string");
  if ((raw.pairs || []).length > 0 && pairs.length === 0) {
    return { ok: false, error: "Backup relationships are missing IDs." };
  }
  const pairMap = new Map(pairs.map((p) => [p.id, p]));
  const shared = [];
  const soloNotes = [];
  for (const s of raw.sessions || []) {
    const norm = normalizeSession(s, pairMap.get(s?.pairId));
    if (!norm) continue;
    if (norm.isSolo) soloNotes.push(norm);
    else shared.push(norm);
  }
  for (const n of raw.soloNotes || []) {
    const norm = normalizeSession({ ...n, mode: "solo", isSolo: true }, pairMap.get(n?.pairId));
    if (norm) soloNotes.push(norm);
  }
  return {
    ok: true,
    data: {
      activeId: typeof raw.activeId === "string" ? raw.activeId : pairs[0]?.id || null,
      pairs,
      sessions: shared,
      soloNotes,
    },
  };
}

function mergeByIdLWW(existing, incoming) {
  const map = new Map();
  for (const item of existing || []) {
    if (item && item.id) map.set(item.id, item);
  }
  for (const item of incoming || []) {
    if (!item || !item.id) continue;
    const cur = map.get(item.id);
    if (!cur || (item.updatedAt || 0) >= (cur.updatedAt || 0)) {
      map.set(item.id, item);
    }
  }
  return Array.from(map.values());
}

export function mergeBackupData(current, incoming, mode = "merge") {
  if (mode === "replace") {
    const pairs = incoming.pairs.length ? incoming.pairs : current.pairs;
    return {
      activeId: incoming.activeId || pairs[0]?.id || null,
      pairs,
      sessions: incoming.sessions,
      soloNotes: incoming.soloNotes,
    };
  }
  const pairs = mergeByIdLWW(current.pairs, incoming.pairs);
  // Merge sessions and also merge nested vows by id LWW
  const sessionMap = new Map();
  for (const s of current.sessions || []) if (s?.id) sessionMap.set(s.id, s);
  for (const s of incoming.sessions || []) {
    if (!s?.id) continue;
    const cur = sessionMap.get(s.id);
    if (!cur) {
      sessionMap.set(s.id, s);
      continue;
    }
    const base = (s.updatedAt || 0) >= (cur.updatedAt || 0) ? s : cur;
    sessionMap.set(s.id, {
      ...base,
      vows: mergeByIdLWW(cur.vows, s.vows),
    });
  }
  const sessions = Array.from(sessionMap.values()).sort((a, b) => (b.date || 0) - (a.date || 0));
  const soloNotes = mergeByIdLWW(current.soloNotes, incoming.soloNotes).sort(
    (a, b) => (b.date || 0) - (a.date || 0)
  );
  return {
    activeId: current.activeId || incoming.activeId || pairs[0]?.id || null,
    pairs,
    sessions,
    soloNotes,
  };
}

/**
 * Resolve a speaker label for solo prep notes (explicitly unattributed by default).
 */
export function soloAuthorLabel(solo, pairNames) {
  if (!solo || !solo.authorSide) return "Private note";
  return resolveName(solo.authorSide, pairNames, solo.names);
}

/**
 * Local calendar YYYY-MM-DD (never UTC, so late-evening ET dates never shift back a day).
 */
export function localDateInputValue(ts = Date.now()) {
  const d = typeof ts === "number" && Number.isFinite(ts) ? new Date(ts) : new Date();
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/**
 * Parse a YYYY-MM-DD string in LOCAL time, preserving today's clock time or
 * anchoring past/future days at 12:00 local noon so DST & UTC conversion never
 * drift the calendar date backward in Americas timezones.
 */
export function parseLocalDateYMD(ymd, referenceTs = Date.now()) {
  const s = typeof ymd === "string" ? ymd.trim() : "";
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!m) return { ok: false, error: "Choose a valid date (YYYY-MM-DD)." };
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return { ok: false, error: "Choose a valid calendar date." };
  }
  const ref = new Date(referenceTs);
  const isToday =
    year === ref.getFullYear() && month === ref.getMonth() + 1 && day === ref.getDate();
  const dt = isToday
    ? new Date(year, month - 1, day, ref.getHours(), ref.getMinutes(), ref.getSeconds(), ref.getMilliseconds())
    : new Date(year, month - 1, day, 12, 0, 0, 0);
  if (dt.getFullYear() !== year || dt.getMonth() !== month - 1 || dt.getDate() !== day) {
    return { ok: false, error: "That calendar date doesn't exist." };
  }
  return { ok: true, ts: dt.getTime() };
}

/**
 * Unified list of emotions named in any session (guided turns or manual off-phone log).
 */
export function sessionFeelings(s) {
  if (!s) return [];
  // When turns carry emotions, count ONLY from turns so mirrored top-level
  // manual feelings never double-count in Patterns or Home summaries.
  const fromTurns = (Array.isArray(s.turns) ? s.turns : [])
    .flatMap((t) => (Array.isArray(t?.feelings) ? t.feelings : []))
    .filter((f) => typeof f === "string" && f.trim())
    .map((f) => f.trim());
  if (fromTurns.length > 0) return fromTurns;
  const fromManual = Array.isArray(s.feelings) ? s.feelings : [];
  return fromManual
    .filter((f) => typeof f === "string" && f.trim())
    .map((f) => f.trim());
}

/**
 * Build a validated manual (off-phone) shared TEA Time session.
 * Uses CSPRNG makeId() for session and promise IDs, never Math.random().
 */
export function buildManualSession(input = {}, pair = null, now = Date.now()) {
  const dateStr = input.dateStr || localDateInputValue(now);
  const parsed = parseLocalDateYMD(dateStr, now);
  if (!parsed.ok) return { ok: false, error: parsed.error };

  const cleanList = (arr) =>
    Array.from(
      new Set(
        (Array.isArray(arr) ? arr : [])
          .filter((f) => typeof f === "string" && f.trim())
          .map((f) => f.trim())
      )
    );

  const topicRaw = typeof input.topic === "string" ? input.topic.trim() : "";
  const topic = topicRaw || "Off-phone TEA Time";
  const note = typeof input.note === "string" ? input.note.trim() : "";

  const thoughtsA = typeof input.thoughtsA === "string" ? input.thoughtsA.trim() : "";
  const thoughtsB = typeof input.thoughtsB === "string" ? input.thoughtsB.trim() : "";
  const feelingsA = cleanList(input.feelingsA);
  const feelingsB = cleanList(input.feelingsB);
  const actionA = typeof input.actionA === "string" ? input.actionA.trim() : "";
  const actionB = typeof input.actionB === "string" ? input.actionB.trim() : "";
  const legacyFeelings = cleanList(input.feelings);

  const hasPerPerson = !!(thoughtsA || thoughtsB || feelingsA.length || feelingsB.length || actionA || actionB);
  const turns = [];
  if (thoughtsA || feelingsA.length || actionA) {
    turns.push({
      who: "a",
      thoughts: thoughtsA,
      feelings: feelingsA,
      ask: actionA,
      offer: "",
      mirror: "",
      withYou: "",
      landed: null,
    });
  }
  if (thoughtsB || feelingsB.length || actionB) {
    turns.push({
      who: "b",
      thoughts: thoughtsB,
      feelings: feelingsB,
      ask: actionB,
      offer: "",
      mirror: "",
      withYou: "",
      landed: null,
    });
  }

  // Keep deduplicated union on top-level feelings for backward compatibility
  // with legacy readers while sessionFeelings() counts turns only when present.
  const feelings = hasPerPerson
    ? cleanList([...feelingsA, ...feelingsB, ...legacyFeelings])
    : legacyFeelings;

  const rawMin = input.minutes;
  const minutes =
    typeof rawMin === "number" && Number.isFinite(rawMin) && rawMin > 0
      ? Math.round(rawMin)
      : 0;

  const vows = [];
  if (actionA) {
    vows.push({
      id: makeId(),
      whoSide: "a",
      done: false,
      text: actionA,
      updatedAt: now,
      deletedAt: null,
    });
  }
  if (actionB) {
    vows.push({
      id: makeId(),
      whoSide: "b",
      done: false,
      text: actionB,
      updatedAt: now,
      deletedAt: null,
    });
  }

  const session = {
    id: makeId(),
    pairId: pair?.id || null,
    date: parsed.ts,
    topic,
    mode: "duo",
    isSolo: false,
    manual: true,
    authorSide: null,
    names: { a: pair?.names?.a || "", b: pair?.names?.b || "" },
    turns,
    feelings,
    note,
    close: { vowA: actionA, vowB: actionB, thanksA: "", thanksB: "" },
    vows,
    headline: "",
    fromSoloId: null,
    minutes,
    updatedAt: now,
    deletedAt: null,
  };
  return { ok: true, session };
}
