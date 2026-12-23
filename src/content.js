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

export const colorForFeeling = (w) =>
  (FEELINGS.find((g) => g.words.includes(String(w || "").toLowerCase())) || { color: "#54635C" }).color;
