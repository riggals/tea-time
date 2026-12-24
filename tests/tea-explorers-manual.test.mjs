import test from "node:test";
import assert from "node:assert/strict";
import {
  FEELINGS,
  topicsFor,
  emotionWheelData,
  lookupEmotion,
  EMOTION_MEANINGS,
  actionIdeasFor,
  colorForFeeling,
} from "../src/content.js";
import {
  normalizeSession,
  localDateInputValue,
  parseLocalDateYMD,
  buildManualSession,
  sessionFeelings,
  openVowsFor,
  keptVowsFor,
  prepareExportData,
  validateBackup,
  mergeBackupData,
} from "../src/domain.js";
import { weeksOf, sessionsFor } from "../src/storageCore.js";
import { recapData, dataToText } from "../src/recap.js";
import { buildRecapPdf } from "../src/export/recapPdf.js";
import { encryptSessionRow, decryptSessionRow } from "../src/sync/engine.js";
import { randomBytes } from "../src/ids.js";

const PAIR = {
  id: "pair-1",
  kind: "partner",
  names: { a: "Steven", b: "Lainey" },
  cups: { a: "celadon", b: "sage" },
};

test("emotion wheel data maps every word cleanly to its FEELINGS family, color, and meaning", () => {
  const wheel = emotionWheelData();
  assert.equal(wheel.length, FEELINGS.length);
  const expectedTotal = FEELINGS.reduce((n, f) => n + f.words.length, 0);
  let seen = 0;
  const unique = new Set();

  for (let i = 0; i < FEELINGS.length; i++) {
    const src = FEELINGS[i];
    const fam = wheel[i];
    assert.equal(fam.group, src.group);
    assert.equal(fam.color, src.color);
    assert.ok(fam.prompt.length > 10, `missing prompt for ${fam.group}`);
    assert.equal(fam.words.length, src.words.length);

    for (const w of fam.words) {
      seen++;
      unique.add(w.word);
      assert.equal(w.family, src.group);
      assert.equal(w.color, src.color);
      assert.equal(colorForFeeling(w.word), src.color);
      assert.ok(EMOTION_MEANINGS[w.word], `missing meaning for ${w.word}`);
      const info = lookupEmotion(w.word.toUpperCase());
      assert.equal(info.word, w.word);
      assert.equal(info.family, src.group);
      assert.equal(info.color, src.color);
    }
  }
  assert.equal(seen, expectedTotal);
  assert.equal(unique.size, expectedTotal);
  assert.equal(lookupEmotion("nonexistent-word"), null);
});

test("topicsFor stays consistent across all 4 relationship kinds", () => {
  for (const kind of ["partner", "family", "friend", "coparent"]) {
    const groups = topicsFor(kind);
    assert.ok(groups.length >= 4, `${kind} should have topic groups`);
    for (const g of groups) {
      assert.ok(g.cat && g.items.length > 0);
      assert.ok(!g.kinds || g.kinds.includes(kind));
    }
  }
});

test("love-language action ideas cover all 5 categories and adapt per relationship kind", () => {
  const byKind = {};
  for (const kind of ["partner", "family", "friend", "coparent"]) {
    const cats = actionIdeasFor(kind);
    byKind[kind] = cats;
    assert.equal(cats.length, 5);
    assert.deepEqual(
      cats.map((c) => c.id),
      ["words", "time", "service", "gestures", "presence"]
    );
    for (const c of cats) {
      assert.ok(c.title.length > 3);
      assert.ok(c.prompt.length > 10);
      assert.ok(c.ideas.length >= 3, `${kind}/${c.id} should have >= 3 ideas`);
      assert.match(c.accent, /^#[0-9A-Fa-f]{6}$/);
    }
  }
  // Presence category adapts warmly to relationship type
  assert.equal(byKind.partner[4].title, "Physical Closeness");
  assert.equal(byKind.family[4].title, "Warm Presence");
  assert.equal(byKind.friend[4].title, "Warm Presence");
  assert.equal(byKind.coparent[4].title, "Calm Presence");
  // Unknown kind falls back safely to partner
  assert.equal(actionIdeasFor("unknown")[4].title, "Physical Closeness");
});

test("parseLocalDateYMD keeps calendar dates local and rejects invalid dates", () => {
  // Reference: late evening Dec 23, 2026 23:15 local
  const late = new Date(2026, 11, 23, 23, 15, 0, 0).getTime();
  assert.equal(localDateInputValue(late), "2026-12-23");

  const today = parseLocalDateYMD("2026-12-23", late);
  assert.equal(today.ok, true);
  assert.equal(localDateInputValue(today.ts), "2026-12-23");

  // Past date anchors at local noon so timezone offset never flips day backward
  const past = parseLocalDateYMD("2026-12-20", late);
  assert.equal(past.ok, true);
  const d = new Date(past.ts);
  assert.equal(d.getFullYear(), 2026);
  assert.equal(d.getMonth(), 11);
  assert.equal(d.getDate(), 20);
  assert.equal(d.getHours(), 12);

  // Reject impossible calendar dates & malformed strings
  assert.equal(parseLocalDateYMD("2026-02-31").ok, false);
  assert.equal(parseLocalDateYMD("2026-13-01").ok, false);
  assert.equal(parseLocalDateYMD("not-a-date").ok, false);
});

test("buildManualSession creates valid minimal and full sessions that count everywhere", () => {
  const now = new Date(2026, 11, 23, 19, 0, 0).getTime();

  // Ultra-minimal manual entry (blank topic, skipped duration, no emotions/actions/note)
  const minRes = buildManualSession({ dateStr: "2026-12-23" }, PAIR, now);
  assert.equal(minRes.ok, true);
  const minS = minRes.session;
  assert.equal(minS.manual, true);
  assert.equal(minS.isSolo, false);
  assert.equal(minS.mode, "duo");
  assert.equal(minS.topic, "Off-phone TEA Time");
  assert.equal(minS.minutes, 0);
  assert.deepEqual(minS.turns, []);
  assert.deepEqual(minS.feelings, []);
  assert.deepEqual(minS.vows, []);
  assert.match(minS.id, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);

  // Full manual entry
  const fullRes = buildManualSession(
    {
      dateStr: "2026-12-22",
      topic: "Holiday schedule check-in",
      minutes: 20,
      feelings: ["grateful", "hopeful", "grateful"],
      actionA: "Confirm dinner time by Thursday",
      actionB: "Share grocery list tomorrow",
      note: "Felt lighter once we slowed down.",
    },
    PAIR,
    now
  );
  assert.equal(fullRes.ok, true);
  const fullS = fullRes.session;
  assert.equal(fullS.manual, true);
  assert.equal(fullS.minutes, 20);
  assert.deepEqual(fullS.feelings, ["grateful", "hopeful"]); // deduped
  assert.equal(fullS.note, "Felt lighter once we slowed down.");
  assert.equal(fullS.vows.length, 2);
  assert.equal(fullS.vows[0].whoSide, "a");
  assert.equal(fullS.vows[1].whoSide, "b");

  // Counts in sessionsFor, weeksOf, openVowsFor, sessionFeelings
  const list = [fullS, minS];
  assert.equal(sessionsFor(list, "pair-1").length, 2);
  assert.equal(weeksOf(list, now), 1);
  assert.equal(openVowsFor(list, PAIR.names).length, 2);
  assert.equal(keptVowsFor(list, PAIR.names).length, 0);
  assert.deepEqual(sessionFeelings(fullS), ["grateful", "hopeful"]);
  assert.deepEqual(sessionFeelings(minS), []);
});

test("manual sessions export cleanly to recapData, plain text, and valid PDF (sparse & full)", () => {
  const now = new Date(2026, 11, 23, 19, 0, 0).getTime();
  const minS = buildManualSession({ dateStr: "2026-12-23" }, PAIR, now).session;
  const fullS = buildManualSession(
    {
      dateStr: "2026-12-22",
      topic: "Weekend walk talk",
      minutes: 15,
      feelings: ["calm", "close"],
      actionA: "Plan Sunday coffee",
      note: "Short and steady.",
    },
    PAIR,
    now
  ).session;

  const dMin = recapData(minS, PAIR.names);
  assert.equal(dMin.manual, true);
  assert.equal(dMin.eyebrow, "TEA TIME — OFF-PHONE LOG");
  const tMin = dataToText(dMin);
  assert.match(tMin, /Logged off the phone\./);
  const pMin = buildRecapPdf(dMin);
  assert.ok(pMin.bytes.length > 500 && pMin.pageCount === 1);

  const dFull = recapData(fullS, PAIR.names);
  const tFull = dataToText(dFull);
  assert.match(tFull, /Duration: 15 min/);
  assert.match(tFull, /Emotions: calm, close/);
  assert.match(tFull, /Takeaway: Short and steady\./);
  assert.match(tFull, /Plan Sunday coffee/);
  const pFull = buildRecapPdf(dFull);
  assert.ok(pFull.bytes.length > 500 && pFull.pageCount === 1);
  const pdfLatin = Buffer.from(pFull.bytes).toString("latin1");
  assert.match(pdfLatin, /OFF-PHONE LOG/);
  assert.match(pdfLatin, /Short and steady/);
});

test("manual sessions round-trip through E2EE sync payload and JSON backup (plus legacy compatibility)", () => {
  const now = new Date(2026, 11, 23, 19, 0, 0).getTime();
  const manual = buildManualSession(
    {
      dateStr: "2026-12-21",
      topic: "Kitchen counter catch-up",
      minutes: 10,
      feelings: ["safe", "grateful"],
      actionA: "Take out recycling early",
      note: "Good reset.",
    },
    PAIR,
    now
  ).session;

  // E2EE round-trip (zero plaintext in payload)
  const key = randomBytes(32);
  const enc = encryptSessionRow(key, "space-abc", manual);
  assert.ok(!JSON.stringify(enc.payload).includes("Kitchen counter"));
  assert.ok(!JSON.stringify(enc.payload).includes("Good reset"));
  const dec = decryptSessionRow(key, "space-abc", enc);
  assert.equal(dec.manual, true);
  assert.equal(dec.topic, "Kitchen counter catch-up");
  assert.equal(dec.minutes, 10);
  assert.deepEqual(dec.feelings, ["safe", "grateful"]);
  assert.equal(dec.note, "Good reset.");

  // Backup export -> validate -> merge preserves manual: true
  const backup = prepareExportData({ activeId: PAIR.id, pairs: [PAIR], sessions: [manual], soloNotes: [] });
  const checked = validateBackup(backup);
  assert.equal(checked.ok, true);
  assert.equal(checked.data.sessions[0].manual, true);
  assert.deepEqual(checked.data.sessions[0].feelings, ["safe", "grateful"]);
  assert.equal(checked.data.sessions[0].note, "Good reset.");

  const merged = mergeBackupData(
    { activeId: PAIR.id, pairs: [PAIR], sessions: [], soloNotes: [] },
    checked.data,
    "merge"
  );
  assert.equal(merged.sessions.length, 1);
  assert.equal(merged.sessions[0].manual, true);

  // Legacy session without manual field normalizes cleanly with manual: false
  const legacy = normalizeSession(
    {
      id: "legacy-1",
      pairId: PAIR.id,
      date: now,
      topic: "Old talk",
      turns: [{ who: "a", thoughts: "hi", feelings: ["calm"] }],
      vows: [],
    },
    PAIR
  );
  assert.equal(legacy.manual, false);
  assert.deepEqual(legacy.feelings, []);
  assert.equal(legacy.note, "");
  assert.deepEqual(sessionFeelings(legacy), ["calm"]);
});
