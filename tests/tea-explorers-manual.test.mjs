import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  FEELINGS,
  ISU_WHEEL,
  ISU_WHEEL_SOURCE,
  LOVE_LANGUAGES_SOURCE,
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
  names: { a: "Christie", b: "Steven" },
  cups: { a: "celadon", b: "sage" },
};

function lum(hex) {
  const h = hex.replace("#", "");
  const [r, g, b] = [0, 2, 4]
    .map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a, b) {
  const la = lum(a);
  const lb = lum(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

test("ISU Wheel of Emotions data matches exact 6/36/72 handout structure, unique IDs, meanings, and WCAG-AA colors", () => {
  const wheel = emotionWheelData();
  assert.equal(wheel.length, 6);
  assert.deepEqual(
    wheel.map((f) => f.group),
    ["Anger", "Disgust", "Sad", "Happy", "Surprise", "Fear"]
  );
  assert.deepEqual(
    wheel.map((f) => f.middle.length),
    [8, 4, 6, 8, 4, 6]
  );

  const ids = new Set();
  const uniqueWords = new Set();
  let midCount = 0;
  let outCount = 0;

  for (const fam of wheel) {
    assert.ok(fam.prompt.length > 10, `missing prompt for ${fam.group}`);
    assert.ok(contrast(fam.color, "#FFFFFF") >= 4.5, `white on ${fam.group} below AA`);
    assert.ok(contrast(fam.color, "#FFF8E8") >= 4.5, `${fam.group} on porcelain below AA`);
    assert.ok(contrast("#1A2322", fam.ringMid) >= 4.5, `ink on ${fam.group} middle ring below AA`);
    assert.ok(contrast("#1A2322", fam.ringOuter) >= 4.5, `ink on ${fam.group} outer ring below AA`);
    assert.ok(!ids.has(fam.id), `duplicate id ${fam.id}`);
    ids.add(fam.id);
    uniqueWords.add(fam.group.toLowerCase());
    assert.ok(EMOTION_MEANINGS[fam.group.toLowerCase()], `missing meaning for ${fam.group}`);

    for (const mid of fam.middle) {
      midCount++;
      assert.ok(!ids.has(mid.id), `duplicate id ${mid.id}`);
      ids.add(mid.id);
      uniqueWords.add(mid.word);
      assert.equal(mid.color, fam.color);
      assert.ok(EMOTION_MEANINGS[mid.word], `missing meaning for ${mid.id}`);
      assert.equal(mid.outer.length, 2, `expected 2 outer emotions for ${mid.id}`);

      const midLookup = lookupEmotion(mid.id);
      assert.equal(midLookup.family, fam.group);
      assert.deepEqual(midLookup.path, [fam.group, mid.label]);
      assert.notEqual(colorForFeeling(mid.word), "#54635C", `unmapped color for ${mid.word}`);

      for (const out of mid.outer) {
        outCount++;
        assert.ok(!ids.has(out.id), `duplicate id ${out.id}`);
        ids.add(out.id);
        uniqueWords.add(out.word);
        assert.equal(out.color, fam.color);
        assert.ok(EMOTION_MEANINGS[out.word], `missing meaning for ${out.id}`);

        const outLookup = lookupEmotion(out.id);
        assert.equal(outLookup.family, fam.group);
        assert.deepEqual(outLookup.path, [fam.group, mid.label, out.label]);
        assert.notEqual(colorForFeeling(out.word), "#54635C", `unmapped color for ${out.word}`);
      }
    }
  }

  assert.equal(midCount, 36);
  assert.equal(outCount, 72);
  assert.equal(ids.size, 114);
  // Handout intentionally repeats 4 labels (abandoned, inadequate, inferior, insecure)
  assert.equal(uniqueWords.size, 110);
  assert.equal(lookupEmotion("nonexistent-word"), null);

  // Source metadata strictly cites ISU handout and "Source unknown"
  assert.equal(
    ISU_WHEEL_SOURCE.url,
    "https://www.isu.edu/media/libraries/counseling-and-testing/documents/Wheel-of-Emotions-Handout-(3).pdf"
  );
  assert.match(ISU_WHEEL_SOURCE.handoutNote, /Source unknown/i);

  // Legacy guided FEELINGS words also still look up cleanly
  for (const g of FEELINGS) {
    for (const w of g.words) {
      assert.equal(colorForFeeling(w), g.color);
      assert.ok(lookupEmotion(w));
    }
  }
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

test("Actions sheet uses Five Love Languages capitalization, verified credit, and exact requested instructions", () => {
  const sheetSrc = fs.readFileSync(new URL("../src/components/ActionsExplorerSheet.js", import.meta.url), "utf8");
  const contentSrc = fs.readFileSync(new URL("../src/content.js", import.meta.url), "utf8");

  assert.ok(!/five love languages/i.test(sheetSrc.replace(/Five Love Languages/g, "")), "lowercase 'five love languages' left in ActionsExplorerSheet.js");
  assert.ok(!/five love languages/i.test(contentSrc.replace(/Five Love Languages/g, "")), "lowercase 'five love languages' left in content.js");
  assert.ok(sheetSrc.includes("Ask for or offer one Action"));
  assert.ok(sheetSrc.includes("One thing you would like to see change in your relationship this week"));
  assert.equal(LOVE_LANGUAGES_SOURCE.author, "Dr. Gary Chapman");
  assert.equal(LOVE_LANGUAGES_SOURCE.publisher, "Northfield Publishing");
  assert.equal(LOVE_LANGUAGES_SOURCE.year, 1992);
  assert.match(LOVE_LANGUAGES_SOURCE.book, /^The Five Love Languages:/);
  assert.equal(LOVE_LANGUAGES_SOURCE.url, "https://5lovelanguages.com/");

  const wheelSheetSrc = fs.readFileSync(new URL("../src/components/EmotionWheelSheet.js", import.meta.url), "utf8");
  assert.ok(wheelSheetSrc.includes("ISU_WHEEL_SOURCE"));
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
      assert.ok(c.title && c.shortLabel && c.prompt);
      assert.ok(c.ideas.length >= 3, `${kind}/${c.id} needs >= 3 ideas`);
    }
  }
  assert.notEqual(byKind.partner[4].title, byKind.coparent[4].title);
});

test("parseLocalDateYMD and localDateInputValue preserve local calendar day with zero UTC drift", () => {
  const late = new Date(2026, 11, 22, 23, 30, 0).getTime();
  assert.equal(localDateInputValue(late), "2026-12-22");
  const parsed = parseLocalDateYMD("2026-12-20", late);
  assert.equal(parsed.ok, true);
  assert.equal(localDateInputValue(parsed.ts), "2026-12-20");
  assert.equal(parseLocalDateYMD("2026-02-30").ok, false);
  assert.equal(parseLocalDateYMD("not-a-date").ok, false);
});

test("per-person buildManualSession populates turns[], attributes thoughts/emotions/actions, and never double-counts", () => {
  const now = new Date(2026, 11, 23, 19, 15, 0).getTime();
  const built = buildManualSession(
    {
      dateStr: "2026-12-22",
      topic: "Holiday schedule check-in",
      minutes: 15,
      thoughtsA: "Felt stretched hosting both sides",
      feelingsA: ["overwhelmed", "hopeful", "overwhelmed"],
      actionA: "Block quiet Sunday morning",
      thoughtsB: "Didn't realize how rushed it felt",
      feelingsB: ["remorseful", "hopeful"],
      actionB: "Handle dinner prep Thursday",
      note: "Really glad we paused to talk.",
    },
    PAIR,
    now
  );
  assert.equal(built.ok, true);
  const s = built.session;
  assert.equal(s.manual, true);
  assert.equal(s.turns.length, 2);
  assert.equal(s.turns[0].who, "a");
  assert.equal(s.turns[0].thoughts, "Felt stretched hosting both sides");
  assert.deepEqual(s.turns[0].feelings, ["overwhelmed", "hopeful"]);
  assert.equal(s.turns[0].ask, "Block quiet Sunday morning");
  assert.equal(s.turns[1].who, "b");
  assert.equal(s.turns[1].thoughts, "Didn't realize how rushed it felt");
  assert.deepEqual(s.turns[1].feelings, ["remorseful", "hopeful"]);
  assert.equal(s.turns[1].ask, "Handle dinner prep Thursday");
  assert.deepEqual(s.feelings, ["overwhelmed", "hopeful", "remorseful"]);

  // ZERO double-counting with mirrored top-level s.feelings!
  assert.deepEqual(sessionFeelings(s), ["overwhelmed", "hopeful", "remorseful", "hopeful"]);

  // Open promises attribute accurately
  const open = openVowsFor([s], PAIR.names);
  assert.equal(open.length, 2);
  assert.equal(open[0].displayWho, "Christie");
  assert.equal(open[1].displayWho, "Steven");

  // Recap model, text, and PDF render per-person sections cleanly without duplicating emotions
  const rd = recapData(s, PAIR.names);
  assert.equal(rd.eyebrow, "TEA TIME — OFF-PHONE LOG");
  assert.equal(rd.turns.length, 2);
  assert.equal(rd.turns[0].who, "Christie");
  assert.equal(rd.turns[1].who, "Steven");
  const txt = dataToText(rd);
  assert.ok(txt.includes("— CHRISTIE —"));
  assert.ok(txt.includes("Thoughts: Felt stretched hosting both sides"));
  assert.ok(txt.includes("Emotions: overwhelmed, hopeful"));
  assert.ok(txt.includes("— STEVEN —"));
  assert.ok(txt.includes("Thoughts: Didn't realize how rushed it felt"));
  assert.ok(txt.includes("Takeaway: Really glad we paused to talk."));
  // Should NOT emit a third top-level "Emotions: overwhelmed, hopeful, remorseful" line
  assert.equal((txt.match(/^Emotions:/gm) || []).length, 2);

  const pdfOut = buildRecapPdf(rd);
  const pdfBytes = pdfOut instanceof Uint8Array ? pdfOut : pdfOut?.bytes;
  assert.ok(pdfBytes instanceof Uint8Array && pdfBytes.length > 500);
  const pdfHead = new TextDecoder("latin1").decode(pdfBytes.slice(0, 8));
  assert.equal(pdfHead, "%PDF-1.4");
  const pdfText = new TextDecoder("latin1").decode(pdfBytes);
  assert.ok(pdfText.includes("OFF-PHONE LOG"));
  assert.ok(pdfText.includes("CHRISTIE"));
  assert.ok(pdfText.includes("STEVEN"));
  assert.ok(pdfText.includes("TAKEAWAY"));
});

test("legacy manual: true sessions (turns: []) remain backward compatible everywhere", () => {
  const now = new Date(2026, 11, 22, 18, 0, 0).getTime();
  const legacyManual = normalizeSession(
    {
      id: "old-manual-1",
      pairId: PAIR.id,
      date: now,
      topic: "Porch chat",
      manual: true,
      turns: [],
      feelings: ["calm", "grateful"],
      note: "Short and warm.",
      minutes: 10,
      vows: [],
    },
    PAIR
  );
  assert.equal(legacyManual.manual, true);
  assert.deepEqual(legacyManual.turns, []);
  assert.deepEqual(sessionFeelings(legacyManual), ["calm", "grateful"]);
  const rd = recapData(legacyManual, PAIR.names);
  const txt = dataToText(rd);
  assert.ok(txt.includes("Emotions: calm, grateful"));
  assert.ok(txt.includes("Takeaway: Short and warm."));
  const pdfOut = buildRecapPdf(rd);
  const pdfBytes = pdfOut instanceof Uint8Array ? pdfOut : pdfOut?.bytes;
  assert.ok(pdfBytes instanceof Uint8Array && pdfBytes.length > 400);
});

test("per-person manual sessions round-trip through E2EE sync and JSON backup cleanly", () => {
  const now = Date.now();
  const manual = buildManualSession(
    {
      dateStr: "2026-12-21",
      topic: "Kitchen counter catch-up",
      minutes: 10,
      thoughtsA: "Needed a quiet reset",
      feelingsA: ["safe", "grateful"],
      actionA: "Take out recycling early",
      thoughtsB: "Happy to slow down",
      feelingsB: ["peaceful", "loving"],
      note: "Good reset.",
    },
    PAIR,
    now
  ).session;

  // E2EE round-trip (zero plaintext in payload)
  const key = randomBytes(32);
  const enc = encryptSessionRow(key, "space-abc", manual);
  assert.ok(!JSON.stringify(enc.payload).includes("Kitchen counter"));
  assert.ok(!JSON.stringify(enc.payload).includes("Needed a quiet reset"));
  assert.ok(!JSON.stringify(enc.payload).includes("Good reset"));
  const dec = decryptSessionRow(key, "space-abc", enc);
  assert.equal(dec.manual, true);
  assert.equal(dec.topic, "Kitchen counter catch-up");
  assert.equal(dec.minutes, 10);
  assert.equal(dec.turns.length, 2);
  assert.equal(dec.turns[0].thoughts, "Needed a quiet reset");
  assert.deepEqual(dec.turns[0].feelings, ["safe", "grateful"]);
  assert.equal(dec.turns[1].thoughts, "Happy to slow down");
  assert.deepEqual(dec.turns[1].feelings, ["peaceful", "loving"]);
  assert.equal(dec.note, "Good reset.");

  // Backup export -> validate -> merge preserves manual: true + turns[]
  const backup = prepareExportData({ activeId: PAIR.id, pairs: [PAIR], sessions: [manual], soloNotes: [] });
  const checked = validateBackup(backup);
  assert.equal(checked.ok, true);
  assert.equal(checked.data.sessions[0].manual, true);
  assert.equal(checked.data.sessions[0].turns.length, 2);
  assert.deepEqual(sessionFeelings(checked.data.sessions[0]), ["safe", "grateful", "peaceful", "loving"]);

  const merged = mergeBackupData(
    { activeId: PAIR.id, pairs: [PAIR], sessions: [], soloNotes: [] },
    checked.data,
    "merge"
  );
  assert.equal(merged.sessions.length, 1);
  assert.equal(merged.sessions[0].turns.length, 2);
});
