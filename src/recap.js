import { resolveName, resolveVowWho, openVowsFor, isSoloSession, isDeleted } from "./domain.js";

/**
 * Turns a saved session into plain text a person can send to their partner.
 * Deliberately readable in a Messages bubble or a Notes entry — no markdown,
 * no app required on the other end.
 */

const dateLine = (ts) =>
  new Date(ts).toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
  });

export function recapText(s, pairNames) {
  if (!s) return "";
  const L = [];
  L.push(isSoloSession(s) ? "TEA TIME — SOLO PREP" : "TEA TIME");
  L.push(dateLine(s.date));
  L.push("");
  L.push(s.topic || "");
  L.push("");

  const turns = Array.isArray(s.turns) ? s.turns : [];
  turns.forEach((t) => {
    const who = isSoloSession(s)
      ? s.authorSide
        ? resolveName(s.authorSide, pairNames, s.names)
        : "Private note"
      : resolveName(t?.who, pairNames, s.names);
    L.push("— " + who.toUpperCase() + " —");
    if (t?.thoughts?.trim()) L.push("Thoughts: " + t.thoughts.trim());
    const feelings = Array.isArray(t?.feelings) ? t.feelings : [];
    if (feelings.length) L.push("Emotions: " + feelings.join(", "));
    if (t?.ask?.trim()) L.push("Action: " + t.ask.trim());
    if (t?.offer?.trim()) L.push("Offered: " + t.offer.trim());
    if (t?.mirror?.trim()) L.push("Heard back as: " + t.mirror.trim());
    if (t?.withYou?.trim()) L.push("On your side: " + t.withYou.trim());
    L.push("");
  });

  if (isSoloSession(s) && s.headline?.trim()) {
    L.push("IF THEY ONLY HEAR ONE THING");
    L.push(s.headline.trim());
    L.push("");
  }

  const vows = isSoloSession(s)
    ? []
    : (Array.isArray(s.vows) ? s.vows : []).filter((v) => v && !isDeleted(v));
  if (vows.length) {
    L.push("PROMISES");
    vows.forEach((v) => {
      const who = resolveVowWho(v, pairNames, s.names);
      L.push((v.done ? "[x] " : "[ ] ") + who + " — " + (v.text || ""));
    });
    L.push("");
  }

  if (!isSoloSession(s)) {
    const thanks = [
      [resolveName("a", pairNames, s.names), s.close?.thanksA],
      [resolveName("b", pairNames, s.names), s.close?.thanksB],
    ].filter(([, txt]) => txt && txt.trim());

    if (thanks.length) {
      L.push("APPRECIATIONS");
      thanks.forEach(([n, txt]) => L.push(n + " — " + txt.trim()));
      L.push("");
    }
  }

  return L.join("\n").trim();
}

/** ALL open promises across ALL shared sessions — consistent with Home & Patterns. */
export function promisesText(sessions, pairNames) {
  const open = openVowsFor(sessions, pairNames);
  if (!open.length) return "No open promises right now.";
  return ["Open promises from our TEA times:", ""]
    .concat(open.map((v) => "[ ] " + v.displayWho + " — " + v.text))
    .join("\n");
}
