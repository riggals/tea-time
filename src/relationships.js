/**
 * TEA Time isn't only for marriages. The practice — take turns, say it back,
 * close the loop — works for anyone who needs to be heard by someone specific.
 *
 * The kind of relationship changes which topics make sense and how the app
 * speaks to you. It never changes the ritual.
 */

export const KINDS = [
  {
    id: "partner",
    label: "Partner",
    long: "Partner or spouse",
    blurb: "The person you've chosen to build a life with.",
  },
  {
    id: "family",
    label: "Family",
    long: "Parent, sibling, or adult child",
    blurb: "The people you didn't choose but want to keep.",
  },
  {
    id: "friend",
    label: "Friend",
    long: "A close friend",
    blurb: "The friendships worth being deliberate about.",
  },
  {
    id: "coparent",
    label: "Co-parent",
    long: "Raising a child together, together or apart",
    blurb: "Where clear communication matters most and comes hardest.",
  },
];

export const kindById = (id) => KINDS.find((k) => k.id === id) || KINDS[0];

/** Label for the pair, e.g. "Sam & Alex". */
export const pairLabel = (pair) => {
  if (!pair) return "";
  const a = (pair.names?.a || "").trim();
  const b = (pair.names?.b || "").trim();
  if (a && b) return `${a} & ${b}`;
  return a || b || "Unnamed";
};
