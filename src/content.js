const ALL = ["partner", "family", "friend", "coparent"];

/**
 * Topic groups, each tagged with the relationship kinds it suits.
 * tier: "starter" highlights gentler openers first for new users without
 * hiding any deeper topics.
 */
export const TOPIC_GROUPS = [
  {
    cat: "Everyday",
    tier: "starter",
    kinds: ALL,
    items: [
      "How this week actually felt for me",
      "Something small that's been building up",
      "Our phones and our attention",
      "Something I've been meaning to tell you",
    ],
  },
  {
    cat: "Closeness",
    tier: "starter",
    kinds: ["partner"],
    items: [
      "When I felt closest to you recently",
      "What makes me feel chosen by you",
      "A way I want to be loved that I've never asked for",
      "How we spend time alone together",
    ],
  },
  {
    cat: "Closeness",
    tier: "starter",
    kinds: ["family", "friend"],
    items: [
      "When I felt closest to you recently",
      "What I most appreciate about you and never say",
      "How much we actually talk, and whether that's enough",
      "Something I'd like us to do together",
    ],
  },
  {
    cat: "The load",
    kinds: ["partner", "coparent"],
    items: [
      "How we split the invisible work",
      "What I'm carrying that you might not see",
      "Money, and what it means to each of us",
    ],
  },
  {
    cat: "Conflict",
    kinds: ALL,
    items: [
      "The argument we keep having",
      "Something I reacted to harder than it deserved",
      "What happens inside me when we disagree",
      "A limit I need to name out loud",
    ],
  },
  {
    cat: "Repair",
    kinds: ALL,
    items: [
      "Something I owe you an apology for",
      "A hurt I haven't fully put down",
      "What I need from you right after we fight",
      "Something I've forgiven but never told you",
    ],
  },
  {
    cat: "Intimacy",
    kinds: ["partner"],
    items: [
      "What affection means to me right now",
      "Something I want more of",
      "Something that's felt off and I've stayed quiet about",
      "How I want to be held — or left alone",
    ],
  },
  {
    cat: "History",
    kinds: ["family"],
    items: [
      "Something from when we were younger that still sits with me",
      "A story about our family I've never checked with you",
      "What I wish had gone differently between us",
      "Something I got wrong about you",
    ],
  },
  {
    cat: "The kids",
    kinds: ["coparent"],
    items: [
      "How we talk about each other in front of them",
      "A decision we need to make together",
      "What I need from you at handoffs",
      "Something I'm worried about with them",
      "Where we're not on the same page",
    ],
  },
  {
    cat: "Distance",
    kinds: ["friend", "family"],
    items: [
      "Something that's made this harder lately",
      "What I need from this friendship right now",
      "A time I needed you and didn't say so",
      "Whether we're drifting, and what to do about it",
    ],
  },
  {
    cat: "Ahead",
    tier: "starter",
    kinds: ["partner"],
    items: [
      "Where I want us to be in a year",
      "A hope I'm scared to say out loud",
      "Family, and what everyone expects of us",
    ],
  },
  {
    cat: "Ahead",
    tier: "starter",
    kinds: ["family", "friend", "coparent"],
    items: [
      "What I want this to look like in a year",
      "Something I want us to change",
      "A hope I'm scared to say out loud",
    ],
  },
];

export const topicsFor = (kind) => {
  const list = TOPIC_GROUPS.filter((g) => !g.kinds || g.kinds.includes(kind));
  // Starter groups appear first while keeping natural ordering within each tier.
  return [...list.filter((g) => g.tier === "starter"), ...list.filter((g) => g.tier !== "starter")];
};

export const topicCountFor = (kind) =>
  topicsFor(kind).reduce((sum, g) => sum + g.items.length, 0);

export const totalTopicCount = () =>
  TOPIC_GROUPS.reduce((sum, g) => sum + g.items.length, 0);

export const TOPICS = TOPIC_GROUPS;

// Emotion families (E in Thoughts, Emotions, Actions).
// Harmonized with the Sunlit Morning palette; all clear 4.5:1 on white (#FFFFFF),
// porcelain (#FFF8E8), honey (#FFF0C2), seafoam (#E3F5F2) and the T / E / A tints.
export const FEELINGS = [
  {
    group: "Tender",
    color: "#6F5A8C",
    words: ["hurt", "vulnerable", "lonely", "sad", "disappointed", "ashamed", "tired"],
  },
  {
    group: "Afraid",
    color: "#3F7284",
    words: ["anxious", "insecure", "overwhelmed", "worried", "unsafe", "bracing"],
  },
  {
    group: "Angry",
    color: "#C23B5D",
    words: ["frustrated", "irritated", "resentful", "defensive", "dismissed", "furious"],
  },
  {
    group: "Longing",
    color: "#865518",
    words: ["unseen", "missing you", "hungry for time", "restless", "nostalgic", "left out"],
  },
  {
    group: "Warm",
    color: "#1F7E4F",
    words: ["grateful", "close", "safe", "appreciated", "proud", "playful", "hopeful"],
  },
  {
    group: "Settled",
    color: "#1472A0",
    words: ["calm", "curious", "relieved", "content", "accepted", "steady"],
  },
];

export const SCAFFOLDS = {
  T: [
    "The story I've been telling myself is…",
    "What I noticed was… and what I made it mean was…",
    "I keep coming back to…",
  ],
  A: ["One action I'll take this week is…", "One thing I'll do differently is…"],
};

export const colorForFeeling = (w) => {
  const key = String(w || "").trim().toLowerCase();
  if (!key) return "#54635C";
  const fromLegacy = FEELINGS.find((g) => g.words.includes(key));
  if (fromLegacy) return fromLegacy.color;
  const fromWheel = _wheelWordMeta.get(key);
  return fromWheel ? fromWheel.color : "#54635C";
};

// ---- ISU Wheel of Emotions (3 concentric rings: 6 core · 36 middle · 72 outer) ----
// Source PDF: Idaho State University Counseling and Testing Service — "Wheel of Emotions"
// Note: the handout itself prints "Source unknown" at the bottom right.
export const ISU_WHEEL_SOURCE = {
  title: "Wheel of Emotions Handout",
  organization: "Idaho State University Counseling and Testing Service",
  handoutNote: "Handout notes: Source unknown",
  url: "https://www.isu.edu/media/libraries/counseling-and-testing/documents/Wheel-of-Emotions-Handout-(3).pdf",
};

export const LOVE_LANGUAGES_SOURCE = {
  concept: "Five Love Languages",
  author: "Dr. Gary Chapman",
  book: "The Five Love Languages: How to Express Heartfelt Commitment to Your Mate",
  publisher: "Northfield Publishing",
  year: 1992,
  url: "https://5lovelanguages.com/",
  disclaimer:
    "TEA Time's prompts and action ideas are original adaptations inspired by this concept, not official or affiliated content.",
};

// Colors are tuned to Option A · Sunlit Morning with >= 4.5:1 WCAG-AA contrast on light surfaces and white text.
export const ISU_WHEEL = [
  {
    id: "anger",
    group: "Anger",
    color: "#B8324D",
    ringMid: "#F5B8C4",
    ringOuter: "#FCE2E7",
    prompt: "Usually guards a hurt, a boundary, or a need that hasn't felt heard.",
    middle: [
      { id: "anger:hurt", label: "Hurt", outer: ["Embarrassed", "Devastated"] },
      { id: "anger:threatened", label: "Threatened", outer: ["Insecure", "Jealous"] },
      { id: "anger:hateful", label: "Hateful", outer: ["Resentful", "Violated"] },
      { id: "anger:mad", label: "Mad", outer: ["Furious", "Enraged"] },
      { id: "anger:aggressive", label: "Aggressive", outer: ["Provoked", "Hostile"] },
      { id: "anger:frustrated", label: "Frustrated", outer: ["Infuriated", "Irritated"] },
      { id: "anger:distant", label: "Distant", outer: ["Withdrawn", "Suspicious"] },
      { id: "anger:critical", label: "Critical", outer: ["Skeptical", "Sarcastic"] },
    ],
  },
  {
    id: "disgust",
    group: "Disgust",
    color: "#6F4698",
    ringMid: "#D4C2E8",
    ringOuter: "#EDE5F6",
    prompt: "A strong pull away from something that feels unfair, off-putting, or hard to stomach.",
    middle: [
      { id: "disgust:disapproval", label: "Disapproval", outer: ["Judgmental", "Loathing"] },
      { id: "disgust:disappointed", label: "Disappointed", outer: ["Repugnant", "Revolted"] },
      { id: "disgust:awful", label: "Awful", outer: ["Revulsion", "Detestable"] },
      { id: "disgust:avoidance", label: "Avoidance", outer: ["Aversion", "Hesitant"] },
    ],
  },
  {
    id: "sad",
    group: "Sad",
    color: "#1B649B",
    ringMid: "#B6D6EE",
    ringOuter: "#DFEFF9",
    prompt: "Carrying heaviness, disappointment, disconnection, or something you're missing.",
    middle: [
      { id: "sad:guilty", label: "Guilty", outer: ["Remorseful", "Ashamed"] },
      { id: "sad:abandoned", label: "Abandoned", outer: ["Ignored", "Victimized"] },
      { id: "sad:despair", label: "Despair", outer: ["Powerless", "Vulnerable"] },
      { id: "sad:depressed", label: "Depressed", outer: ["Inferior", "Empty"] },
      { id: "sad:lonely", label: "Lonely", outer: ["Abandoned", "Isolated"] },
      { id: "sad:bored", label: "Bored", outer: ["Apathetic", "Indifferent"] },
    ],
  },
  {
    id: "happy",
    group: "Happy",
    color: "#8C5F0B",
    coreFill: "#F2C63D",
    coreInk: "#1A2322",
    ringMid: "#FBE399",
    ringOuter: "#FFF4CC",
    prompt: "Signals of closeness, warmth, safety, energy, and quiet momentum.",
    middle: [
      { id: "happy:optimistic", label: "Optimistic", outer: ["Inspired", "Open"] },
      { id: "happy:intimate", label: "Intimate", outer: ["Playful", "Sensitive"] },
      { id: "happy:peaceful", label: "Peaceful", outer: ["Hopeful", "Loving"] },
      { id: "happy:powerful", label: "Powerful", outer: ["Provocative", "Courageous"] },
      { id: "happy:accepted", label: "Accepted", outer: ["Respected", "Fulfilled"] },
      { id: "happy:proud", label: "Proud", outer: ["Important", "Confident"] },
      { id: "happy:interested", label: "Interested", outer: ["Amused", "Inquisitive"] },
      { id: "happy:joyful", label: "Joyful", outer: ["Ecstatic", "Liberated"] },
    ],
  },
  {
    id: "surprise",
    group: "Surprise",
    color: "#0B6E7D",
    ringMid: "#AEDFE6",
    ringOuter: "#DCF2F5",
    prompt: "When something lands unexpectedly — bright, jarring, or still sinking in.",
    middle: [
      { id: "surprise:excited", label: "Excited", outer: ["Energetic", "Eager"] },
      { id: "surprise:amazed", label: "Amazed", outer: ["Awe", "Astonished"] },
      { id: "surprise:confused", label: "Confused", outer: ["Perplexed", "Disillusioned"] },
      { id: "surprise:startled", label: "Startled", outer: ["Dismayed", "Shocked"] },
    ],
  },
  {
    id: "fear",
    group: "Fear",
    color: "#1F7E4F",
    ringMid: "#B2DFC5",
    ringOuter: "#DEF3E7",
    prompt: "Your nervous system bracing for loss, rejection, uncertainty, or getting it wrong.",
    middle: [
      { id: "fear:scared", label: "Scared", outer: ["Terrified", "Frightened"] },
      { id: "fear:anxious", label: "Anxious", outer: ["Overwhelmed", "Worried"] },
      { id: "fear:insecure", label: "Insecure", outer: ["Inadequate", "Inferior"] },
      { id: "fear:submissive", label: "Submissive", outer: ["Worthless", "Insignificant"] },
      { id: "fear:rejected", label: "Rejected", outer: ["Inadequate", "Alienated"] },
      { id: "fear:humiliated", label: "Humiliated", outer: ["Disrespected", "Ridiculed"] },
    ],
  },
];

// ---- Dynamic Emotion Wheel metadata ----

export const EMOTION_FAMILY_PROMPTS = {
  Tender: "Often shows up when something that matters feels exposed or sore.",
  Afraid: "Your nervous system bracing for loss, rejection, or getting it wrong.",
  Angry: "Usually guards a hurt, a boundary, or a need that hasn't been heard.",
  Longing: "Reaching toward connection, warmth, or time that feels out of reach.",
  Warm: "Signals of closeness, appreciation, safety, and quiet momentum.",
  Settled: "Grounded feelings that help hard conversations stay steady.",
  // ISU core families
  Anger: "Usually guards a hurt, a boundary, or a need that hasn't felt heard.",
  Disgust: "A strong pull away from something that feels unfair, off-putting, or hard to stomach.",
  Sad: "Carrying heaviness, disappointment, disconnection, or something you're missing.",
  Happy: "Signals of closeness, warmth, safety, energy, and quiet momentum.",
  Surprise: "When something lands unexpectedly — bright, jarring, or still sinking in.",
  Fear: "Your nervous system bracing for loss, rejection, uncertainty, or getting it wrong.",
};

export const EMOTION_MEANINGS = {
  // Existing guided FEELINGS cues
  hurt: "Something landed sharply — even if it wasn't meant to.",
  vulnerable: "Sharing something real without knowing how it'll be received.",
  lonely: "Feeling on your own, even when you're in the same room.",
  sad: "Carrying a heaviness or a quiet disappointment.",
  disappointed: "Hoping for one thing and meeting another.",
  ashamed: "Feeling like you failed — not just that something went sideways.",
  tired: "Low on bandwidth, patience, or emotional fuel.",
  anxious: "Your mind running ahead trying to protect you from what might happen.",
  insecure: "Wondering if you're steady, enough, or really chosen here.",
  overwhelmed: "Too many things asking for you at once with no clear edge.",
  worried: "Holding a specific concern that won't let go.",
  unsafe: "Feeling guarded instead of able to relax and be honest.",
  bracing: "Tense and expecting friction before anything has even happened.",
  frustrated: "Blocked or stuck repeating something that shouldn't be this hard.",
  irritated: "Small friction building up because something underneath feels off.",
  resentful: "Carrying an unspoken score or a load that hasn't felt fair.",
  defensive: "Trying fast to explain or protect yourself when you feel misread.",
  dismissed: "Feeling brushed past instead of genuinely listened to.",
  furious: "White-hot anger — usually a sign to pause, breathe, and slow down.",
  unseen: "Showing up and doing a lot while wondering if it gets noticed.",
  "missing you": "Wanting real closeness with someone you feel a little far from.",
  "hungry for time": "Craving unhurried time together without phones or logistics.",
  restless: "Knowing something wants attention or change, even vaguely.",
  nostalgic: "Missing an easier season or a way you used to feel together.",
  "left out": "Feeling outside the circle of a plan, decision, or moment.",
  grateful: "Noticing something someone did — and letting it count.",
  close: "Feeling genuinely on the same team right now.",
  safe: "Trusting you can speak plainly without paying a price for it.",
  appreciated: "Feeling seen for the effort you actually put in.",
  proud: "Recognizing growth, effort, or something you built together.",
  playful: "Light, easy energy — room to smile and breathe together.",
  hopeful: "Sensing a realistic path forward that feels better than today.",
  calm: "Steady enough to listen first and respond instead of react.",
  curious: "Open to understanding what's happening for them, not just proving a point.",
  relieved: "The knot loosened — something hard got easier to hold.",
  content: "Right here feels like enough, without rushing to fix anything.",
  accepted: "Allowed to be yourself without performing or hiding parts.",
  steady: "Grounded through a tough moment without shutting down.",

  // ISU Core
  anger: "Heat rising around a hurt, a crossed boundary, or something that feels unfair.",
  disgust: "A gut recoil from something that feels wrong, off-putting, or hard to accept.",
  happy: "Warmth, ease, or genuine energy around what's going well.",
  surprise: "Caught off guard — something landed differently than expected.",
  fear: "Alertness or tension when something you care about feels at risk.",

  // ISU Anger middle & outer
  embarrassed: "Exposed or self-conscious after a moment felt awkward or seen.",
  devastated: "Knocked flat by something that hurt deeply.",
  threatened: "Sensing something important — trust, safety, or standing — is at risk.",
  jealous: "Fear of losing closeness, attention, or a place that matters to you.",
  hateful: "Intense hostility or hard edges built up after repeated hurt.",
  violated: "Feeling like a clear personal boundary or trust was crossed.",
  mad: "Clear, hot anger that wants a pause before responding.",
  enraged: "Overwhelming anger — a strong signal to step back and cool off first.",
  aggressive: "Pushed into fight mode, wanting to push back hard.",
  provoked: "Feeling poked or baited into a reaction.",
  hostile: "Guarded and sharp toward the other person.",
  infuriated: "Boiling frustration where small things feel impossible to shrug off.",
  distant: "Pulling back to protect yourself or get breathing room.",
  withdrawn: "Going quiet or stepping out of the conversation.",
  suspicious: "Having a hard time taking words or intentions at face value.",
  critical: "Zooming in on flaws or keeping score of what went wrong.",
  skeptical: "Doubting that things will actually change this time.",
  sarcastic: "Wrapping real irritation or hurt inside a joke or sting.",

  // ISU Disgust middle & outer
  disapproval: "Feeling that an action or choice doesn't sit right with your values.",
  judgmental: "Quickly labeling someone instead of staying curious.",
  loathing: "Deep, heavy dislike that makes closeness feel hard.",
  repugnant: "Finding a behavior or situation deeply unacceptable.",
  revolted: "Strongly turned off and wanting immediate distance.",
  awful: "Feeling grim, drained, or unsettled by how things went.",
  revulsion: "An intense stomach-drop urge to pull away.",
  detestable: "Feeling harsh, lingering rejection toward what happened.",
  avoidance: "Steering around a topic, person, or moment to dodge discomfort.",
  aversion: "Quietly wanting no part of something.",
  hesitant: "Holding back because you're unsure how it will land.",

  // ISU Sad middle & outer
  guilty: "Wishing you'd handled something differently.",
  remorseful: "Feeling genuine sorrow for your part and wanting to make it right.",
  abandoned: "Feeling left behind or without someone in your corner.",
  ignored: "Feeling unheard, brushed past, or invisible in the moment.",
  victimized: "Feeling unfairly targeted or stuck taking the hit.",
  despair: "Feeling worn down with little hope things can turn around.",
  powerless: "Feeling like nothing you do moves the needle.",
  depressed: "A heavy, low fog that makes even small steps feel slow.",
  inferior: "Comparing yourself and feeling smaller or less than.",
  empty: "Feeling hollow, numb, or running on fumes.",
  isolated: "Feeling cut off from support or understanding.",
  bored: "Flat and disconnected from what's happening right now.",
  apathetic: "Hard to summon energy or care about the outcome.",
  indifferent: "Emotionally checked out — neither pulled close nor pushed away.",

  // ISU Happy middle & outer
  optimistic: "Expecting things can genuinely go well from here.",
  inspired: "Sparked with fresh energy or ideas you want to act on.",
  open: "Receptive and willing to hear another perspective.",
  intimate: "Warm, trusting closeness where you can drop your guard.",
  sensitive: "Tuned in and deeply feeling the moment together.",
  peaceful: "Quiet, unhurried ease without urgency pulling at you.",
  loving: "Deep warmth, care, and wanting the best for someone.",
  powerful: "Grounded confidence in your own voice and choices.",
  provocative: "Bold, energized, and willing to shake up a stale routine.",
  courageous: "Choosing to show up honestly even when it feels scary.",
  respected: "Feeling valued and treated as an equal.",
  fulfilled: "Satisfied that what matters to you is showing up in real life.",
  important: "Knowing you genuinely count and have a place here.",
  confident: "Steady trust in yourself and how you handle things.",
  interested: "Drawn in and genuinely wanting to know more.",
  amused: "Light-hearted, smiling, enjoying the humor in the moment.",
  inquisitive: "Asking real questions out of curiosity, not a trap.",
  joyful: "Bright, unmistakable gladness.",
  ecstatic: "Lit up with high, celebratory happiness.",
  liberated: "Relieved and free of a weight that had been holding you back.",

  // ISU Surprise middle & outer
  excited: "Buzzing with good energy about what's ahead.",
  energetic: "Refreshed, awake, and ready to move.",
  eager: "Looking forward to jumping in.",
  amazed: "Pleasantly struck by something better or bigger than expected.",
  awe: "Quiet wonder that slows you down for a second.",
  astonished: "Caught completely off guard in a striking way.",
  confused: "Unsure what just happened or what it means.",
  perplexed: "Trying to puzzle together pieces that don't quite fit.",
  disillusioned: "Let down after realizing something isn't what you pictured.",
  startled: "A sudden jolt before your brain catches up.",
  dismayed: "Thrown and discouraged by an unexpected turn.",
  shocked: "Still stunned by how sharply something shifted.",

  // ISU Fear middle & outer
  scared: "Feeling real fear or wanting protection right now.",
  terrified: "Intense fear where thinking clearly gets tough.",
  frightened: "Shaken and on high alert.",
  inadequate: "Worrying you don't measure up or aren't enough.",
  submissive: "Shrinking back or yielding just to avoid friction.",
  worthless: "A painful dip into feeling like you don't matter.",
  insignificant: "Feeling small, overlooked, or easy to replace.",
  rejected: "Feeling pushed out or not wanted.",
  alienated: "Feeling like an outsider even around people you know.",
  humiliated: "Deeply stung by feeling lowered or exposed in front of others.",
  disrespected: "Feeling treated without basic care or consideration.",
  ridiculed: "Feeling laughed at or mocked instead of taken seriously.",
};

// Build fast case-insensitive lookup maps covering BOTH ISU_WHEEL and legacy FEELINGS.
const _wheelWordMeta = new Map();
const _isuIdMeta = new Map();

for (const core of ISU_WHEEL) {
  const coreWord = core.group.toLowerCase();
  const coreEntry = {
    id: core.id,
    ring: "core",
    word: coreWord,
    label: core.group,
    family: core.group,
    familyId: core.id,
    middleLabel: null,
    path: [core.group],
    color: core.color,
    ringMid: core.ringMid,
    ringOuter: core.ringOuter,
    prompt: core.prompt,
    meaning: EMOTION_MEANINGS[coreWord] || core.prompt,
  };
  _isuIdMeta.set(core.id, coreEntry);
  if (!_wheelWordMeta.has(coreWord)) _wheelWordMeta.set(coreWord, coreEntry);

  for (const mid of core.middle) {
    const midWord = mid.label.toLowerCase();
    const midEntry = {
      id: mid.id,
      ring: "middle",
      word: midWord,
      label: mid.label,
      family: core.group,
      familyId: core.id,
      middleLabel: mid.label,
      path: [core.group, mid.label],
      color: core.color,
      ringMid: core.ringMid,
      ringOuter: core.ringOuter,
      prompt: core.prompt,
      meaning: EMOTION_MEANINGS[midWord] || core.prompt,
    };
    _isuIdMeta.set(mid.id, midEntry);
    if (!_wheelWordMeta.has(midWord)) _wheelWordMeta.set(midWord, midEntry);

    for (const outLabel of mid.outer) {
      const outWord = outLabel.toLowerCase();
      const outId = `${mid.id}:${outWord.replace(/\s+/g, "-")}`;
      const outEntry = {
        id: outId,
        ring: "outer",
        word: outWord,
        label: outLabel,
        family: core.group,
        familyId: core.id,
        middleLabel: mid.label,
        path: [core.group, mid.label, outLabel],
        color: core.color,
        ringMid: core.ringMid,
        ringOuter: core.ringOuter,
        prompt: core.prompt,
        meaning: EMOTION_MEANINGS[outWord] || core.prompt,
      };
      _isuIdMeta.set(outId, outEntry);
      if (!_wheelWordMeta.has(outWord)) _wheelWordMeta.set(outWord, outEntry);
    }
  }
}

export const emotionWheelData = () =>
  ISU_WHEEL.map((core) => ({
    id: core.id,
    group: core.group,
    color: core.color,
    coreFill: core.coreFill || core.color,
    coreInk: core.coreInk || "#FFFFFF",
    ringMid: core.ringMid,
    ringOuter: core.ringOuter,
    prompt: core.prompt,
    middle: core.middle.map((mid) => ({
      id: mid.id,
      word: mid.label.toLowerCase(),
      label: mid.label,
      family: core.group,
      color: core.color,
      meaning: EMOTION_MEANINGS[mid.label.toLowerCase()] || core.prompt,
      outer: mid.outer.map((outLabel) => {
        const outWord = outLabel.toLowerCase();
        return {
          id: `${mid.id}:${outWord.replace(/\s+/g, "-")}`,
          word: outWord,
          label: outLabel,
          family: core.group,
          middleLabel: mid.label,
          color: core.color,
          meaning: EMOTION_MEANINGS[outWord] || core.prompt,
        };
      }),
    })),
    // Flat list of all middle + outer words under this core family for quick chips / compat.
    words: core.middle.flatMap((mid) => [
      {
        id: mid.id,
        word: mid.label.toLowerCase(),
        label: mid.label,
        ring: "middle",
        family: core.group,
        color: core.color,
        meaning: EMOTION_MEANINGS[mid.label.toLowerCase()] || core.prompt,
      },
      ...mid.outer.map((outLabel) => {
        const outWord = outLabel.toLowerCase();
        return {
          id: `${mid.id}:${outWord.replace(/\s+/g, "-")}`,
          word: outWord,
          label: outLabel,
          ring: "outer",
          middleLabel: mid.label,
          family: core.group,
          color: core.color,
          meaning: EMOTION_MEANINGS[outWord] || core.prompt,
        };
      }),
    ]),
  }));

export const lookupEmotion = (wordOrId) => {
  const raw = String(wordOrId || "").trim();
  if (!raw) return null;
  if (_isuIdMeta.has(raw)) return _isuIdMeta.get(raw);
  const key = raw.toLowerCase();
  if (_wheelWordMeta.has(key)) return _wheelWordMeta.get(key);
  for (const f of FEELINGS) {
    const match = f.words.find((w) => w.toLowerCase() === key);
    if (match) {
      return {
        id: `legacy:${key}`,
        ring: "legacy",
        word: match,
        label: match,
        family: f.group,
        familyId: f.group.toLowerCase(),
        middleLabel: null,
        path: [f.group, match],
        color: f.color,
        prompt: EMOTION_FAMILY_PROMPTS[f.group] || "",
        meaning: EMOTION_MEANINGS[key] || "",
      };
    }
  }
  return null;
};

// ---- Actions inspiration (inspired by the Five Love Languages) ----
// Fresh, original prompts & small concrete actions — never lifted book text.

export const LOVE_LANGUAGE_CATEGORIES = [
  {
    id: "words",
    title: "Words of Affirmation",
    shortLabel: "Words",
    accent: "#1472A0",
    tint: "#EAF5FC",
    prompt: "What specific sentence would reassure them — or help you feel backed up?",
    ideas: {
      all: [
        "Name one specific thing you noticed and appreciated this week.",
        "Send a short midday text just to say what you're glad about between you.",
        "Say the quiet part out loud: “Here's what I respect about how you handled that.”",
        "Offer reassurance before a stressful moment instead of waiting until after.",
      ],
      partner: [
        "Name one specific thing you noticed them carry this week — and thank them plainly.",
        "Leave a quick handwritten note in their bag, jacket, or by the coffee.",
        "Tell them one reason you're glad you're building a life with them.",
      ],
      family: [
        "Tell them one memory with them you still appreciate.",
        "Say clearly what they got right — without tacking on a 'but'.",
        "Check in with a voice note instead of a rushed logistics text.",
      ],
      friend: [
        "Tell them straight out why this friendship matters to you.",
        "Point out a strength you admire that they might overlook in themselves.",
        "Follow up after their big day just to say you're rooting for them.",
      ],
      coparent: [
        "Acknowledge one thing they handled smoothly for the kids this week.",
        "State a clear thank-you for flexibility on a schedule change.",
        "Keep written messages warm, direct, and free of digs.",
      ],
    },
  },
  {
    id: "time",
    title: "Quality Time",
    shortLabel: "Time",
    accent: "#6F5A8C",
    tint: "#F1EEF6",
    prompt: "Where could you give 20 uninterrupted minutes this week — phones face down?",
    ideas: {
      all: [
        "Take a 15-minute walk together with phones left in pockets.",
        "Share coffee or tea without a TV, podcast, or to-do list running.",
        "Put one real hangout on the calendar this week and protect it.",
      ],
      partner: [
        "Carve out 20 phone-free minutes after dinner just to catch up on life, not logistics.",
        "Sit down for a low-key couch date or porch sit one night this week.",
        "Plan a simple morning coffee together before the day ramps up.",
      ],
      family: [
        "Call without multitasking — sit down and give the whole call your focus.",
        "Share one meal this week with no screens on the table.",
        "Ask one open question about their week and stay curious through the answer.",
      ],
      friend: [
        "Book a recurring coffee walk so staying close doesn't depend on free time.",
        "Show up to something ordinary with them — an errand, a park sit, a quick lunch.",
        "Put your phone face down for the whole visit.",
      ],
      coparent: [
        "Set a calm 15-minute weekly check-in away from the kids to align on schedules.",
        "Handle kid logistics in one calm batch instead of scattered late-night texts.",
        "Show up on time and unhurried for a smooth, steady handoff.",
      ],
    },
  },
  {
    id: "service",
    title: "Acts of Service",
    shortLabel: "Service",
    accent: "#1F7E4F",
    tint: "#E9F7EF",
    prompt: "What small load could you lift off their plate before they have to ask?",
    ideas: {
      all: [
        "Take one recurring chore fully off their mental list for the week.",
        "Handle a nagging errand they've been dreading and report back when it's done.",
        "Ask: “What's one concrete thing that would make tomorrow 10% lighter?”",
      ],
      partner: [
        "Own dinner + cleanup completely one night so they can fully turn off.",
        "Tackle the invisible task you both keep walking past before being asked.",
        "Prep tomorrow's mornings (coffee, lunches, meds, bags) quietly tonight.",
      ],
      family: [
        "Bring a ready-to-eat meal, drop off groceries, or run one practical errand.",
        "Help fix, organize, or research one small thing that's been hanging over them.",
        "Follow through on a favor on the exact day you promised.",
      ],
      friend: [
        "Offer something concrete instead of “let me know if you need anything” — e.g., drop off soup or give a ride.",
        "Show up to help move, pack, watch kids, or sit through a tough appointment.",
        "Send a helpful link, intro, or note right when you think of it.",
      ],
      coparent: [
        "Confirm school forms, appointments, or gear early so they aren't scrambling.",
        "Share the exact pickup/prep details in one clear message ahead of time.",
        "Offer to cover one small pinch-point before it turns into friction.",
      ],
    },
  },
  {
    id: "gestures",
    title: "Thoughtful Gestures",
    shortLabel: "Gestures",
    accent: "#865518",
    tint: "#FFF5D9",
    prompt: "What tiny, remembered detail would say “I was actually thinking of you”?",
    ideas: {
      all: [
        "Pick up their favorite snack, drink, or treat just because you passed it.",
        "Remember a date or milestone coming up and mention it first.",
        "Send a song, photo, or link that genuinely reminded you of them.",
      ],
      partner: [
        "Make their morning cup the way they like it without being asked.",
        "Bring home a small favorite thing — flowers, a snack, or a book they mentioned.",
        "Save a photo of a good moment between you and send it with one line.",
      ],
      family: [
        "Frame or text an old family photo with a short note about what you remember.",
        "Drop off a favorite homemade treat or handwritten card for no occasion.",
        "Remember their doctor visit, travel day, or big milestone and check in first.",
      ],
      friend: [
        "Drop off their go-to coffee or pastry before a long week.",
        "Pass along a book, playlist, or recipe that fits their exact taste.",
        "Mark their big wins with a small card or thoughtful text.",
      ],
      coparent: [
        "Send a favorite photo of the kids from an ordinary happy moment.",
        "Pass along a jacket, school art, or keepsake promptly without holding onto it.",
        "Acknowledge the kids' big moments together so everyone feels thought of.",
      ],
    },
  },
  {
    id: "presence",
    title: "Physical Closeness",
    shortLabel: "Presence",
    accent: "#C23B5D",
    tint: "#FDECF0",
    prompt: "What kind of warmth, closeness, or calm presence feels best right now?",
    titleByKind: {
      partner: "Physical Closeness",
      family: "Warm Presence",
      friend: "Warm Presence",
      coparent: "Calm Presence",
    },
    shortByKind: {
      partner: "Closeness",
      family: "Presence",
      friend: "Presence",
      coparent: "Presence",
    },
    promptByKind: {
      partner: "What kind of touch, affection, or closeness feels grounding — with zero pressure?",
      family: "How can you show up warmly in person — a hug, sitting close, or steady calm?",
      friend: "How can you show up warmly — a real hug, sitting side by side, being fully there?",
      coparent: "How can you keep interactions steady, respectful, and calm for both of you and the kids?",
    },
    ideas: {
      partner: [
        "Share a full 20-second hug when you reunite — no rushing straight to chores.",
        "Reach for their hand on a walk or sit close on the couch for a few minutes.",
        "Ask directly: “Would you want closeness right now, or some quiet space?”",
      ],
      family: [
        "Offer a genuine hug on arrival and goodbye instead of a distracted wave.",
        "Sit right beside them when talking through something heavy.",
        "Show up in person for the small moments, not just the big holidays.",
      ],
      friend: [
        "Greet with a warm hug or shoulder squeeze if that's comfortable for you both.",
        "Walk side by side — sometimes harder talks land easier without stiff eye contact.",
        "Just sit with them quietly when there's nothing to fix.",
      ],
      coparent: [
        "Keep handoffs warm, unhurried, and respectful — steady body language matters.",
        "Give clear breathing room when a topic heats up, with a set time to pick it back up.",
        "Stay grounded and predictable so the kids feel safe between both homes.",
      ],
    },
  },
];

export const actionIdeasFor = (kind = "partner") => {
  const safeKind = ["partner", "family", "friend", "coparent"].includes(kind) ? kind : "partner";
  return LOVE_LANGUAGE_CATEGORIES.map((cat) => ({
    id: cat.id,
    title: (cat.titleByKind && cat.titleByKind[safeKind]) || cat.title,
    shortLabel: (cat.shortByKind && cat.shortByKind[safeKind]) || cat.shortLabel,
    accent: cat.accent,
    tint: cat.tint,
    prompt: (cat.promptByKind && cat.promptByKind[safeKind]) || cat.prompt,
    ideas: (cat.ideas && cat.ideas[safeKind]) || cat.ideas.all || [],
  }));
};
