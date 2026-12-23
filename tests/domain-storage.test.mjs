import test from "node:test";
import assert from "node:assert/strict";
import {
  isSoloSession,
  sharedSessions,
  openVowsFor,
  keptVowsFor,
  resolveName,
  resolveVowWho,
  normalizeSession,
  draftFromSolo,
  createTimer,
  startTimer,
  pauseTimer,
  elapsedSeconds,
  prepareExportData,
  validateBackup,
  mergeBackupData,
} from "../src/domain.js";
import {
  createStorage,
  DATA_KEY,
  DRAFT_KEY,
  OUTBOX_KEY,
  PREFS_KEY,
  CORRUPT_PREFIX,
  sessionsFor,
  weeksOf,
  fmtClock,
} from "../src/storageCore.js";
import { recapText, promisesText } from "../src/recap.js";
import { makeId } from "../src/ids.js";
import { topicsFor, topicCountFor, totalTopicCount } from "../src/content.js";

function memoryAdapter(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    map,
    async getItem(k) {
      return map.has(k) ? map.get(k) : null;
    },
    async setItem(k, v) {
      map.set(k, String(v));
    },
    async removeItem(k) {
      map.delete(k);
    },
  };
}

test("makeId generates unique RFC4122 v4 UUIDs", () => {
  const ids = new Set();
  for (let i = 0; i < 200; i++) {
    const id = makeId();
    assert.match(id, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    ids.add(id);
  }
  assert.equal(ids.size, 200);
});

test("legacy v1 migration folds single couple and splits solo entries out", () => {
  const adapter = memoryAdapter({
    [DATA_KEY]: JSON.stringify({
      names: { a: "Sam", b: "Alex" },
      cups: { a: "oat", b: "sage" },
      sessions: [
        {
          id: "s-duo",
          date: 1700000000000,
          topic: "Phones",
          mode: "duo",
          names: { a: "Sam", b: "Alex" },
          turns: [{ who: "a", thoughts: "Busy week", feelings: ["tired"] }],
          vows: [{ id: "v1", who: "Sam", text: "Phone away at dinner", done: false }],
          minutes: 12,
        },
        {
          id: "s-solo-legacy",
          date: 1700000010000,
          topic: "Prep note",
          mode: "solo",
          names: { a: "Sam", b: "Alex" },
          turns: [{ who: "a", thoughts: "My private thought" }], // missing feelings!
          close: { vowA: "Legacy headline stored in vowA" },
          vows: [{ id: "bad", who: "Sam", text: "should never exist", done: false }],
        },
      ],
    }),
  });
  return createStorage(adapter).loadAll().then((res) => {
    assert.equal(res.status, "ok");
    assert.equal(res.data.pairs.length, 1);
    assert.equal(res.data.sessions.length, 1);
    assert.equal(res.data.soloNotes.length, 1);
    assert.equal(res.data.sessions[0].vows[0].whoSide, "a");
    assert.equal(res.data.soloNotes[0].isSolo, true);
    assert.equal(res.data.soloNotes[0].headline, "Legacy headline stored in vowA");
    assert.equal(res.data.soloNotes[0].close.vowA, "");
    assert.deepEqual(res.data.soloNotes[0].vows, []);
    assert.deepEqual(res.data.soloNotes[0].turns[0].feelings, []);
  });
});

test("corrupted JSON on loadAll does NOT overwrite primary key and preserves raw backup", async () => {
  const broken = "{ this is not valid JSON !!!";
  const adapter = memoryAdapter({ [DATA_KEY]: broken });
  const store = createStorage(adapter);

  const res = await store.loadAll();
  assert.equal(res.status, "error");
  assert.equal(adapter.map.get(DATA_KEY), broken); // Primary untouched!
  assert.ok(res.backupKey && res.backupKey.startsWith(CORRUPT_PREFIX));
  assert.equal(adapter.map.get(res.backupKey), broken);
  assert.equal(await store.getCorruptBackup(res.backupKey), broken);
});

test("saveAll surfaces storage failure instead of swallowing", async () => {
  const failing = {
    async getItem() { return null; },
    async setItem() { throw new Error("Quota exceeded"); },
    async removeItem() {},
  };
  const res = await createStorage(failing).saveAll({ activeId: "p1", pairs: [], sessions: [], soloNotes: [] });
  assert.equal(res.ok, false);
  assert.match(res.error, /Quota exceeded/);
});

test("wipeAll clears primary, draft, outbox, and prefs without re-saving phantom data", async () => {
  const adapter = memoryAdapter({
    [DATA_KEY]: "{}",
    [DRAFT_KEY]: "{}",
    [OUTBOX_KEY]: "[]",
    [PREFS_KEY]: "{}",
  });
  const res = await createStorage(adapter).wipeAll();
  assert.equal(res.ok, true);
  assert.equal(adapter.map.size, 0);
});

test("solo prep is strictly excluded from sharedSessions, cups, streaks, openVows, and recap", () => {
  const now = Date.now();
  const list = [
    { id: "1", pairId: "p1", date: now, mode: "duo", isSolo: false, vows: [] },
    { id: "2", pairId: "p1", date: now, mode: "duo", isSolo: false, vows: [] },
    { id: "3", pairId: "p1", date: now, mode: "solo", isSolo: true, vows: [{ id: "sv", text: "nope", done: false }] },
  ];
  assert.equal(isSoloSession(list[2]), true);
  assert.equal(sharedSessions(list).length, 2);
  assert.equal(sessionsFor(list, "p1").length, 2);
  assert.equal(Math.floor(sharedSessions(list).length / 3), 0); // NOT 1!
  assert.equal(openVowsFor(list, { a: "A", b: "B" }).length, 0);
  assert.equal(weeksOf([{ id: "3", mode: "solo", isSolo: true, date: now }], now), 0);
});

test("draftFromSolo brings solo prep cleanly into a duo draft without corrupting vowA", () => {
  const solo = {
    id: "solo-1",
    topic: "Money",
    authorSide: "b",
    headline: "I just want to plan together.",
    turns: [
      {
        who: "a",
        thoughts: "Bills felt tense.",
        feelings: ["anxious", "tired"],
        ask: "Review budget Sunday",
        offer: "Bring receipts",
      },
    ],
  };
  const draft = draftFromSolo(solo, "b");
  assert.equal(draft.mode, "duo");
  assert.equal(draft.topic, "Money");
  assert.equal(draft.fromSoloId, "solo-1");
  assert.equal(draft.close.vowA, ""); // Never leaked into vowA!
  assert.match(draft.turns[1].thoughts, /Bills felt tense/);
  assert.match(draft.turns[1].thoughts, /I just want to plan together/);
  assert.deepEqual(draft.turns[1].feelings, ["anxious", "tired"]);
  assert.equal(draft.turns[1].ask, "Review budget Sunday");
  assert.equal(draft.turns[0].thoughts, "");
});

test("full-session timer runs across speaker swaps and pauses cleanly on background", () => {
  let t = createTimer(1000);
  t = startTimer(t, 1000);
  assert.equal(elapsedSeconds(t, 61000), 60);
  // Speaker swap does NOT reset timer
  assert.equal(elapsedSeconds(t, 181000), 180);
  // Background pause
  t = pauseTimer(t, 181000);
  assert.equal(elapsedSeconds(t, 500000), 180); // paused
  // Resume into close
  t = startTimer(t, 500000);
  assert.equal(elapsedSeconds(t, 530000), 210);
  assert.equal(fmtClock(210), "03:30");
});

test("openVowsFor and promisesText scan ALL sessions beyond the last 4", () => {
  const sessions = Array.from({ length: 7 }, (_, i) => ({
    id: `s${i}`,
    pairId: "p1",
    date: 1700000000000 + i * 1000,
    topic: `Topic ${i}`,
    mode: "duo",
    isSolo: false,
    names: { a: "OldA", b: "OldB" },
    turns: [],
    vows: [
      { id: `v${i}`, whoSide: i % 2 === 0 ? "a" : "b", text: `Promise ${i}`, done: i === 2 },
    ],
  }));

  const currentNames = { a: "Jordan", b: "Casey" };
  const open = openVowsFor(sessions, currentNames);
  assert.equal(open.length, 6); // Includes index 0,1,3,4,5,6 (NOT capped at 4!)
  assert.ok(open.some((v) => v.id === "v6"));
  assert.ok(open.some((v) => v.id === "v0"));
  assert.equal(open[0].displayWho, "Jordan"); // Dynamic rename!
  const kept = keptVowsFor(sessions, currentNames);
  assert.equal(kept.length, 1);
  assert.equal(kept[0].id, "v2");

  const txt = promisesText(sessions, currentNames);
  assert.match(txt, /Jordan — Promise 0/);
  assert.match(txt, /Casey — Promise 5/);
  assert.doesNotMatch(txt, /undefined/);
});

test("dynamic name resolution & malformed feelings guards in recapText", () => {
  assert.equal(resolveName("a", { a: "", b: "" }, { a: "", b: "" }), "Partner A");
  assert.equal(resolveName("b", { a: "", b: "" }, { a: "", b: "" }), "Partner B");
  assert.equal(resolveVowWho({ whoSide: "b" }, { a: "Mia", b: "Noah" }, { a: "Old", b: "Old2" }), "Noah");

  const s = normalizeSession({
    id: "m1",
    date: 1700000000000,
    topic: "Repair",
    mode: "duo",
    names: {},
    turns: [{ who: "a", thoughts: "Hello", feelings: null }],
    vows: [{ id: "v1", whoSide: "b", text: "Check in tonight", done: false }],
    close: { thanksB: "Thanks for listening." },
  });
  const txt = recapText(s, { a: "", b: "" });
  assert.doesNotMatch(txt, /undefined/);
  assert.match(txt, /PARTNER A/);
  assert.match(txt, /Partner B — Check in tonight/);
});

test("backup export, validation, merge LWW, and replace", () => {
  const cur = {
    activeId: "p1",
    pairs: [{ id: "p1", kind: "partner", names: { a: "A", b: "B" }, updatedAt: 100 }],
    sessions: [
      {
        id: "s1",
        pairId: "p1",
        date: 100,
        updatedAt: 100,
        topic: "Old",
        mode: "duo",
        isSolo: false,
        vows: [{ id: "v1", whoSide: "a", text: "V", done: false, updatedAt: 100 }],
      },
    ],
    soloNotes: [{ id: "sn1", pairId: "p1", isSolo: true, mode: "solo", topic: "Solo", updatedAt: 100 }],
  };
  const exp = prepareExportData(cur);
  assert.equal(exp.format, "teatime-backup");
  assert.match(exp.warning, /UNENCRYPTED/i);

  assert.equal(validateBackup({ nope: true }).ok, false);
  assert.equal(validateBackup({ format: "teatime-backup", pairs: "bad" }).ok, false);

  const incoming = {
    ...exp,
    sessions: [
      {
        ...exp.sessions[0],
        topic: "Updated",
        updatedAt: 200,
        vows: [{ id: "v1", whoSide: "a", text: "V", done: true, updatedAt: 250 }],
      },
    ],
  };
  const validated = validateBackup(incoming);
  assert.equal(validated.ok, true);
  const merged = mergeBackupData(cur, validated.data, "merge");
  assert.equal(merged.sessions[0].topic, "Updated");
  assert.equal(merged.sessions[0].vows[0].done, true);
  assert.equal(merged.soloNotes.length, 1);

  const replaced = mergeBackupData(cur, { ...validated.data, soloNotes: [] }, "replace");
  assert.equal(replaced.soloNotes.length, 0);
});

test("topic counts and starter tier ordering", () => {
  assert.equal(totalTopicCount(), 46);
  assert.equal(topicCountFor("partner"), 26);
  assert.equal(topicCountFor("family"), 27);
  assert.equal(topicCountFor("friend"), 23);
  assert.equal(topicCountFor("coparent"), 23);
  assert.equal(topicsFor("partner")[0].tier, "starter");
});
