/**
 * Cups of tea.
 *
 * Every three finished sessions, a couple "finishes a cup" and a new glaze
 * opens up. It's joint, it never regresses, and it's cosmetic — you can't read
 * "we have four cups" as a verdict on your marriage, which is exactly the point.
 */

export const SESSIONS_PER_CUP = 3;

export const GLAZES = [
  { id: "celadon", name: "Celadon", note: "Where everyone starts.", img: require("../assets/cups/celadon.png") },
  { id: "sage",    name: "Sage",    note: "Where everyone starts.", img: require("../assets/cups/sage.png") },
  { id: "oat",     name: "Oat",     note: "Your first finished cup.", img: require("../assets/cups/oat.png") },
  { id: "mist",    name: "Mist",    note: "Two cups in.",           img: require("../assets/cups/mist.png") },
  { id: "moss",    name: "Moss",    note: "Nine conversations.",    img: require("../assets/cups/moss.png") },
  { id: "plum",    name: "Plum",    note: "A dozen.",               img: require("../assets/cups/plum.png") },
  { id: "clay",    name: "Clay",    note: "Fifteen.",               img: require("../assets/cups/clay.png") },
  { id: "ash",     name: "Ash",     note: "Eighteen.",              img: require("../assets/cups/ash.png") },
  { id: "honey",   name: "Honey",   note: "Twenty-one.",            img: require("../assets/cups/honey.png") },
  { id: "indigo",  name: "Indigo",  note: "Twenty-four.",           img: require("../assets/cups/indigo.png") },
  { id: "slate",   name: "Slate",   note: "Twenty-seven.",          img: require("../assets/cups/slate.png") },
  { id: "steeped", name: "Steeped", note: "Thirty conversations. This one's rare.", img: require("../assets/cups/steeped.png") },
];

/** The first two are open from the start; each finished cup opens one more. */
export const cupsFinished = (n) => Math.floor(n / SESSIONS_PER_CUP);

export const unlockedCount = (sessionCount) =>
  Math.min(GLAZES.length, 2 + cupsFinished(sessionCount));

export const isUnlocked = (glazeIndex, sessionCount) =>
  glazeIndex < unlockedCount(sessionCount);

export const glazeById = (id) => GLAZES.find((g) => g.id === id) || GLAZES[0];

/** Sessions remaining before the next cup is finished. */
export const towardNextCup = (n) => {
  const done = n % SESSIONS_PER_CUP;
  return { done, left: SESSIONS_PER_CUP - done };
};

/** True when this session was the one that finished a cup. */
export const justFinishedCup = (n) => n > 0 && n % SESSIONS_PER_CUP === 0;

/** The glaze that opened up at this count, if any. */
export const glazeUnlockedAt = (sessionCount) => {
  const i = 1 + cupsFinished(sessionCount);
  return i < GLAZES.length ? GLAZES[i] : null;
};
