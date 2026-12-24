import { resolveName, resolveVowWho, openVowsFor, isSoloSession, isDeleted } from "./domain.js";

/**
 * Turns a saved session into plain text a person can send to their partner.
 * Deliberately readable in a Messages bubble or a Notes entry — no markdown,
 * no app required on the other end.
 *
 * Also exposes structured display models (recapData / promisesData) that the
 * PDF and image exporters render. Everything here is pure and client-side:
 * no IDs, emails, or sync metadata are copied into the display model.
 */

export const RECAP_FOOTER = "tea time · Thoughts, Emotions, Actions";

const dateLine = (ts) =>
  new Date(ts).toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
  });

const shortDateLine = (ts) => {
  if (typeof ts !== "number" || !Number.isFinite(ts)) return "";
  try {
    return new Date(ts).toLocaleDateString(undefined, { month: "short", day: "numeric" });
  } catch {
    return "";
  }
};

const str = (v) => (typeof v === "string" ? v.trim() : "");

/** Local-calendar YYYY-MM-DD (never the UTC date, so late-evening sessions keep their day). */
export function localDateStamp(ts) {
  const d = typeof ts === "number" && Number.isFinite(ts) ? new Date(ts) : new Date();
  const p = (n) => String(n).padStart(2, "0");
  return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate());
}

/** Structured display model for one session recap (shared or solo prep). */
export function recapData(s, pairNames) {
  if (!s) return null;
  const solo = isSoloSession(s);
  const turns = (Array.isArray(s.turns) ? s.turns : []).filter(Boolean).map((t) => {
    const who = solo
      ? s.authorSide
        ? resolveName(s.authorSide, pairNames, s.names)
        : "Private note"
      : resolveName(t?.who, pairNames, s.names);
    return {
      who,
      thoughts: str(t?.thoughts),
      emotions: (Array.isArray(t?.feelings) ? t.feelings : [])
        .filter((f) => typeof f === "string" && f.trim())
        .map((f) => f.trim()),
      action: str(t?.ask),
      offered: str(t?.offer),
      mirror: str(t?.mirror),
      withYou: str(t?.withYou),
    };
  });

  const vows = solo
    ? []
    : (Array.isArray(s.vows) ? s.vows : [])
        .filter((v) => v && !isDeleted(v))
        .map((v) => ({
          done: !!v.done,
          displayWho: resolveVowWho(v, pairNames, s.names),
          text: str(v.text),
        }));

  const appreciations = solo
    ? []
    : [
        [resolveName("a", pairNames, s.names), s.close?.thanksA],
        [resolveName("b", pairNames, s.names), s.close?.thanksB],
      ]
        .filter(([, txt]) => typeof txt === "string" && txt.trim())
        .map(([displayWho, txt]) => ({ displayWho, text: txt.trim() }));

  const manual = !solo && !!s.manual;
  const feelings = manual && Array.isArray(s.feelings)
    ? s.feelings.filter((f) => typeof f === "string" && f.trim()).map((f) => f.trim())
    : [];
  const note = manual ? str(s.note) : "";
  const minutes = typeof s.minutes === "number" && Number.isFinite(s.minutes) && s.minutes > 0
    ? Math.round(s.minutes)
    : 0;

  return {
    kind: "session",
    eyebrow: solo ? "TEA TIME — SOLO PREP" : manual ? "TEA TIME — OFF-PHONE LOG" : "TEA TIME",
    title: solo ? "TEA Time — Solo prep" : manual ? "TEA Time (off-phone)" : "TEA Time",
    dateLabel: dateLine(s.date),
    dateStamp: localDateStamp(s.date),
    topic: typeof s.topic === "string" ? s.topic : "",
    isSolo: solo,
    manual,
    minutes,
    feelings,
    note,
    turns,
    headline: solo ? str(s.headline) : "",
    vows,
    appreciations,
    footer: RECAP_FOOTER,
  };
}

/** Structured display model for ALL open promises across shared sessions. */
export function promisesData(sessions, pairNames, now = Date.now()) {
  const open = openVowsFor(sessions, pairNames);
  return {
    kind: "promises",
    eyebrow: "OPEN PROMISES",
    title: "TEA Time — Open promises",
    dateLabel: dateLine(now),
    dateStamp: localDateStamp(now),
    topic: open.length
      ? open.length === 1
        ? "1 promise still open"
        : open.length + " promises still open"
      : "No open promises right now.",
    isSolo: false,
    turns: [],
    headline: "",
    vows: open.map((v) => ({
      done: false,
      displayWho: v.displayWho,
      text: str(v.text),
      dateLabel: shortDateLine(v.sessionDate),
      topic: str(v.sessionTopic),
    })),
    appreciations: [],
    empty: open.length === 0,
    footer: RECAP_FOOTER,
  };
}

function sessionTextFromData(d) {
  const L = [];
  L.push(d.eyebrow);
  L.push(d.dateLabel);
  L.push("");
  L.push(d.topic || "");
  L.push("");

  d.turns.forEach((t) => {
    L.push("— " + t.who.toUpperCase() + " —");
    if (t.thoughts) L.push("Thoughts: " + t.thoughts);
    if (t.emotions.length) L.push("Emotions: " + t.emotions.join(", "));
    if (t.action) L.push("Action: " + t.action);
    if (t.offered) L.push("Offered: " + t.offered);
    if (t.mirror) L.push("Heard back as: " + t.mirror);
    if (t.withYou) L.push("On your side: " + t.withYou);
    L.push("");
  });

  if (d.manual) {
    const hasTurns = Array.isArray(d.turns) && d.turns.length > 0;
    if (d.minutes > 0) {
      L.push("Duration: " + d.minutes + " min");
      L.push("");
    }
    if (!hasTurns && Array.isArray(d.feelings) && d.feelings.length) {
      L.push("Emotions: " + d.feelings.join(", "));
      L.push("");
    }
    if (d.note) {
      L.push("Takeaway: " + d.note);
      L.push("");
    }
    if (!hasTurns && !d.minutes && (!d.feelings || !d.feelings.length) && !d.note && (!d.vows || !d.vows.length)) {
      L.push("Logged off the phone.");
      L.push("");
    }
  }

  if (d.isSolo && d.headline) {
    L.push("IF THEY ONLY HEAR ONE THING");
    L.push(d.headline);
    L.push("");
  }

  if (d.vows.length) {
    L.push("PROMISES");
    d.vows.forEach((v) => {
      L.push((v.done ? "[x] " : "[ ] ") + v.displayWho + " — " + v.text);
    });
    L.push("");
  }

  if (d.appreciations.length) {
    L.push("APPRECIATIONS");
    d.appreciations.forEach((a) => L.push(a.displayWho + " — " + a.text));
    L.push("");
  }

  return L.join("\n").trim();
}

function promisesTextFromData(d) {
  if (!d.vows.length) return "No open promises right now.";
  return ["Open promises from our TEA times:", ""]
    .concat(d.vows.map((v) => "[ ] " + v.displayWho + " — " + v.text))
    .join("\n");
}

/** Plain text for any display model (session or promises). */
export function dataToText(d) {
  if (!d) return "";
  return d.kind === "promises" ? promisesTextFromData(d) : sessionTextFromData(d);
}

export function recapText(s, pairNames) {
  if (!s) return "";
  return sessionTextFromData(recapData(s, pairNames));
}

/** ALL open promises across ALL shared sessions — consistent with Home & Patterns. */
export function promisesText(sessions, pairNames) {
  return promisesTextFromData(promisesData(sessions, pairNames));
}

/**
 * Safe download/share filename. Never includes the topic or any session text.
 *   tea-time-2026-12-23.pdf · tea-time-open-promises-2026-12-23.png
 */
export function recapFilename(data, ext) {
  const clean = (v, fallback) => {
    const out = String(v || "")
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "");
    return out || fallback;
  };
  const kind = data && data.kind === "promises" ? "-open-promises" : "";
  const stamp = /^\d{4}-\d{2}-\d{2}$/.test(data?.dateStamp || "")
    ? data.dateStamp
    : localDateStamp();
  const e = ["pdf", "png", "txt"].includes(String(ext || "").toLowerCase()) ? String(ext).toLowerCase() : "pdf";
  return "tea-time" + kind + "-" + stamp + "." + e;
}
