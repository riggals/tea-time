import test from "node:test";
import assert from "node:assert/strict";
import { recapData, promisesData, recapText, promisesText, recapFilename, dataToText } from "../src/recap.js";
import { buildRecapPdf, buildPromisesPdf, toWinAnsi } from "../src/export/recapPdf.js";

const names = { a: "Mia", b: "Renée" };
const D = new Date(2026, 11, 23, 21, 0).getTime();

const couple = {
  id: "sess-secret-id-123",
  pairId: "pair-secret",
  ownerEmail: "someone@example.com",
  date: D,
  topic: "Weekend plans & feeling stretched thin",
  mode: "duo",
  names: { a: "Old A", b: "Old B" },
  turns: [
    { who: "a", thoughts: "I’ve been carrying the mornings — “invisible” work.", feelings: ["Tired", "Hopeful"], ask: "Split mornings?", offer: "I’ll plan Sundays.", mirror: "You heard me.", withYou: "" },
    { who: "b", thoughts: "I didn’t realize. Café, naïve, jalapeño 💛✨", feelings: ["Surprised", "Caring"], ask: "", offer: "I’ll take Tuesdays.", mirror: "", withYou: "Sounds fair." },
  ],
  vows: [
    { id: "v1", whoSide: "b", text: "Take Tuesday mornings.", done: true },
    { id: "v2", whoSide: "a", text: "Plan Sunday evenings.", done: false },
    { id: "v3", whoSide: "a", text: "Deleted promise text", done: false, deletedAt: 99 },
  ],
  close: { thanksA: "Thanks for listening.", thanksB: "Thanks for telling me." },
};

const solo = {
  id: "solo-secret",
  date: D,
  topic: "Asking for help",
  mode: "solo",
  isSolo: true,
  authorSide: "b",
  names,
  turns: [{ who: "a", thoughts: "Private thoughts", feelings: ["Anxious"], ask: "Plan evenings?", offer: "" }],
  headline: "I want us to feel like a team.",
  vows: [{ id: "sv", whoSide: "a", text: "Should never appear", done: false }],
  close: { thanksA: "Should never appear either" },
};

const latin1 = (bytes) => Buffer.from(bytes).toString("latin1");

function parseXref(bytes) {
  const s = latin1(bytes);
  const m = /startxref\n(\d+)\n%%EOF/.exec(s);
  assert.ok(m, "startxref present");
  const xrefPos = Number(m[1]);
  assert.equal(s.slice(xrefPos, xrefPos + 4), "xref");
  const lines = s.slice(xrefPos).split("\n");
  const count = Number(lines[1].split(" ")[1]);
  const offsets = [];
  for (let i = 1; i < count; i++) offsets.push(Number(lines[2 + i].slice(0, 10)));
  return { xrefPos, offsets, s };
}

function assertValidPdf(res) {
  const s = latin1(res.bytes);
  assert.ok(s.startsWith("%PDF-1.4"));
  assert.ok(s.trimEnd().endsWith("%%EOF"));
  const { offsets, s: full } = parseXref(res.bytes);
  offsets.forEach((off, i) => {
    assert.equal(full.slice(off, off + String(i + 1).length + 6), i + 1 + " 0 obj", "xref offset " + (i + 1));
  });
  assert.equal(res.sizeBytes, res.bytes.length);
  const pages = (s.match(/\/Type \/Page\b(?!s)/g) || []).length;
  assert.equal(pages, res.pageCount);
  assert.doesNotMatch(s, /\/Info\b|\/ID\b/);
}

test("recapData builds shared session display model with dynamic names and no deleted vows", () => {
  const d = recapData(couple, names);
  assert.equal(d.kind, "session");
  assert.equal(d.eyebrow, "TEA TIME");
  assert.equal(d.isSolo, false);
  assert.equal(d.dateStamp, "2026-12-23");
  assert.equal(d.turns[0].who, "Mia");
  assert.equal(d.turns[1].who, "Renée");
  assert.deepEqual(d.turns[0].emotions, ["Tired", "Hopeful"]);
  assert.equal(d.turns[0].action, "Split mornings?");
  assert.equal(d.turns[0].offered, "I’ll plan Sundays.");
  assert.equal(d.vows.length, 2);
  assert.equal(d.vows[0].displayWho, "Renée");
  assert.equal(d.vows[0].done, true);
  assert.deepEqual(d.appreciations.map((a) => a.displayWho), ["Mia", "Renée"]);
  assert.equal(d.footer, "tea time · Thoughts, Emotions, Actions");
  const json = JSON.stringify(d);
  assert.doesNotMatch(json, /secret|example\.com|Deleted promise/);
  assert.equal(recapData(null, names), null);
});

test("recapData marks solo prep and never includes promises or appreciations", () => {
  const d = recapData(solo, names);
  assert.equal(d.eyebrow, "TEA TIME — SOLO PREP");
  assert.equal(d.isSolo, true);
  assert.equal(d.turns[0].who, "Renée");
  assert.equal(d.headline, "I want us to feel like a team.");
  assert.deepEqual(d.vows, []);
  assert.deepEqual(d.appreciations, []);
  assert.doesNotMatch(JSON.stringify(d), /Should never appear/);
  const unattributed = recapData({ ...solo, authorSide: null }, names);
  assert.equal(unattributed.turns[0].who, "Private note");
});

test("promisesData lists open promises across shared sessions with context, skipping solo/deleted", () => {
  const sessions = [
    couple,
    { ...solo },
    { ...couple, id: "s2", date: D - 3 * 86400000, topic: "Money talks", vows: [{ id: "x", whoSide: "a", text: "Review budget", done: false }] },
    { ...couple, id: "s3", deletedAt: 5, vows: [{ id: "y", whoSide: "b", text: "From deleted session", done: false }] },
  ];
  const d = promisesData(sessions, names, D);
  assert.equal(d.kind, "promises");
  assert.equal(d.eyebrow, "OPEN PROMISES");
  assert.equal(d.topic, "2 promises still open");
  assert.deepEqual(d.vows.map((v) => v.text), ["Plan Sunday evenings.", "Review budget"]);
  assert.equal(d.vows[1].topic, "Money talks");
  assert.ok(d.vows[0].dateLabel);
  assert.doesNotMatch(JSON.stringify(d), /secret|example\.com|Deleted|From deleted/);
  const empty = promisesData([], names, D);
  assert.equal(empty.empty, true);
  assert.equal(promisesText([], names), "No open promises right now.");
});

test("plain text is derived from the structured model with Thoughts / Emotions / Actions wording", () => {
  const txt = recapText(couple, names);
  assert.equal(txt, dataToText(recapData(couple, names)));
  assert.match(txt, /^TEA TIME\n/);
  assert.match(txt, /Thoughts: /);
  assert.match(txt, /Emotions: Tired, Hopeful/);
  assert.match(txt, /Action: Split mornings\?/);
  assert.match(txt, /\[x\] Renée — Take Tuesday mornings\./);
  assert.doesNotMatch(txt, /Feelings:|Asked:/);
  const st = recapText(solo, names);
  assert.match(st, /^TEA TIME — SOLO PREP/);
  assert.match(st, /IF THEY ONLY HEAR ONE THING/);
  assert.doesNotMatch(st, /PROMISES|APPRECIATIONS/);
  assert.equal(promisesText([couple], names), "Open promises from our TEA times:\n\n[ ] Mia — Plan Sunday evenings.");
});

test("recapFilename is sanitized and never contains topic text", () => {
  const d = recapData(couple, names);
  assert.equal(recapFilename(d, "pdf"), "tea-time-2026-12-23.pdf");
  assert.equal(recapFilename(d, "png"), "tea-time-2026-12-23.png");
  const p = promisesData([couple], names, D);
  assert.equal(recapFilename(p, "png"), "tea-time-open-promises-2026-12-23.png");
  const evil = recapFilename({ kind: "../../etc", dateStamp: "../x" }, "p d/f");
  assert.match(evil, /^tea-time-\d{4}-\d{2}-\d{2}\.pdf$/);
  assert.equal(recapFilename(null, "pdf").startsWith("tea-time-"), true);
  assert.doesNotMatch(recapFilename(d, "pdf"), /Weekend/);
});

test("WinAnsi encoding keeps smart punctuation and accents, drops emoji safely", () => {
  const b = toWinAnsi("‘a’ “b” — – … · • é ñ");
  assert.deepEqual(b, [0x91, 97, 0x92, 32, 0x93, 98, 0x94, 32, 0x97, 32, 0x96, 32, 0x85, 32, 0xb7, 32, 0x95, 32, 0xe9, 32, 0xf1]);
  const e = String.fromCharCode(...toWinAnsi("Love 💛✨ you 👨‍👩‍👧 ok ā"));
  assert.equal(e, "Love you ok a");
  assert.deepEqual(toWinAnsi(null), []);
  assert.deepEqual(toWinAnsi(undefined), []);
});

test("PDF: single-page couple session is valid with byte-accurate xref", () => {
  const small = { ...couple, vows: [], close: {} , turns: [couple.turns[0]] };
  const res = buildRecapPdf(recapData(small, names));
  assertValidPdf(res);
  assert.equal(res.pageCount, 1);
});

test("PDF: smart quotes, dashes and accents survive; emoji stripped; no ids or emails", () => {
  const res = buildRecapPdf(recapData(couple, names));
  assertValidPdf(res);
  const s = latin1(res.bytes);
  const oct = (n) => "\\" + n.toString(8);
  assert.ok(s.includes("REN" + oct(0xc9) + "E"), "E-acute encoded as WinAnsi octal");
  assert.ok(s.includes(oct(0x92)), "right single quote");
  assert.ok(s.includes(oct(0x93)), "left double quote");
  assert.ok(s.includes(oct(0x97)), "em dash");
  assert.doesNotMatch(s, /secret|example\.com/);
  assert.ok(s.includes("(TEA TIME)"));
  assert.ok(s.includes("PROMISES"));
  assert.ok(s.includes("APPRECIATIONS"));
});

test("PDF: solo prep shows headline callout and no promises", () => {
  const res = buildRecapPdf(recapData(solo, names));
  assertValidPdf(res);
  const s = latin1(res.bytes);
  assert.ok(s.includes("SOLO PREP"));
  assert.ok(s.includes("IF THEY ONLY HEAR ONE THING"));
  assert.ok(!s.includes("(PROMISES)"));
  assert.ok(!s.includes("Should never appear"));
});

test("PDF: promises list, including empty list", () => {
  const res = buildPromisesPdf(promisesData([couple], names, D));
  assertValidPdf(res);
  assert.ok(latin1(res.bytes).includes("(OPEN PROMISES)"));
  const empty = buildPromisesPdf(promisesData([], names, D));
  assertValidPdf(empty);
  assert.ok(latin1(empty.bytes).includes("No open promises right now."));
  assertValidPdf(buildRecapPdf(null));
});

test("PDF: long multi-turn session paginates with Page X of Y and handles huge words", () => {
  const turns = [];
  for (let i = 0; i < 8; i++) {
    turns.push({
      who: i % 2 ? "b" : "a",
      thoughts: ("Thought " + i + " ").repeat(i === 2 ? 400 : 30) + "x".repeat(300),
      feelings: ["Worried", "Hopeful", "Guarded", "Tender", "Frustrated", "Curious", "Relieved"],
      ask: "Could we check in on Sunday?",
      offer: "I’ll bring notes.",
    });
  }
  const res = buildRecapPdf(recapData({ ...couple, turns }, names));
  assertValidPdf(res);
  assert.ok(res.pageCount >= 2);
  const s = latin1(res.bytes);
  assert.ok(s.includes("Page 1 of " + res.pageCount));
  assert.ok(s.includes("Page " + res.pageCount + " of " + res.pageCount));
  assert.ok(s.includes("continued"));

  const many = Array.from({ length: 60 }, (_, i) => ({ ...couple, id: "m" + i, vows: [{ id: "mv" + i, whoSide: "a", text: "Promise " + i, done: false }] }));
  const p = buildPromisesPdf(promisesData(many, names, D));
  assertValidPdf(p);
  assert.ok(p.pageCount >= 2);
});

test("PDF: parentheses and backslashes in user text are escaped", () => {
  const s = { ...couple, topic: "Plans (maybe) \\ backslash", turns: [{ who: "a", thoughts: "a (b) \\ c" }] };
  const res = buildRecapPdf(recapData(s, names));
  assertValidPdf(res);
  const str = latin1(res.bytes);
  const bs = String.fromCharCode(92);
  assert.ok(str.includes("Plans " + bs + "(maybe" + bs + ")"), "parens escaped");
  assert.ok(str.includes(bs + bs + " backslash"), "backslash escaped");
});
