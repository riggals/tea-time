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

// ---- Dynamic Emotion Wheel metadata (single source of truth derived from FEELINGS) ----

export const EMOTION_FAMILY_PROMPTS = {
  Tender: "Often shows up when something that matters feels exposed or sore.",
  Afraid: "Your nervous system bracing for loss, rejection, or getting it wrong.",
  Angry: "Usually guards a hurt, a boundary, or a need that hasn't been heard.",
  Longing: "Reaching toward connection, warmth, or time that feels out of reach.",
  Warm: "Signals of closeness, appreciation, safety, and quiet momentum.",
  Settled: "Grounded feelings that help hard conversations stay steady.",
};

export const EMOTION_MEANINGS = {
  // Tender
  hurt: "Something landed sharply — even if it wasn't meant to.",
  vulnerable: "Sharing something real without knowing how it'll be received.",
  lonely: "Feeling on your own, even when you're in the same room.",
  sad: "Carrying a heaviness or a quiet disappointment.",
  disappointed: "Hoping for one thing and meeting another.",
  ashamed: "Feeling like you failed — not just that something went sideways.",
  tired: "Low on bandwidth, patience, or emotional fuel.",
  // Afraid
  anxious: "Your mind running ahead trying to protect you from what might happen.",
  insecure: "Wondering if you're steady, enough, or really chosen here.",
  overwhelmed: "Too many things asking for you at once with no clear edge.",
  worried: "Holding a specific concern that won't let go.",
  unsafe: "Feeling guarded instead of able to relax and be honest.",
  bracing: "Tense and expecting friction before anything has even happened.",
  // Angry
  frustrated: "Blocked or stuck repeating something that shouldn't be this hard.",
  irritated: "Small friction building up because something underneath feels off.",
  resentful: "Carrying an unspoken score or a load that hasn't felt fair.",
  defensive: "Trying fast to explain or protect yourself when you feel misread.",
  dismissed: "Feeling brushed past instead of genuinely listened to.",
  furious: "White-hot anger — usually a sign to pause, breathe, and slow down.",
  // Longing
  unseen: "Showing up and doing a lot while wondering if it gets noticed.",
  "missing you": "Wanting real closeness with someone you feel a little far from.",
  "hungry for time": "Craving unhurried time together without phones or logistics.",
  restless: "Knowing something wants attention or change, even vaguely.",
  nostalgic: "Missing an easier season or a way you used to feel together.",
  "left out": "Feeling outside the circle of a plan, decision, or moment.",
  // Warm
  grateful: "Noticing something someone did — and letting it count.",
  close: "Feeling genuinely on the same team right now.",
  safe: "Trusting you can speak plainly without paying a price for it.",
  appreciated: "Feeling seen for the effort you actually put in.",
  proud: "Recognizing growth, effort, or something you built together.",
  playful: "Light, easy energy — room to smile and breathe together.",
  hopeful: "Sensing a realistic path forward that feels better than today.",
  // Settled
  calm: "Steady enough to listen first and respond instead of react.",
  curious: "Open to understanding what's happening for them, not just proving a point.",
  relieved: "The knot loosened — something hard got easier to hold.",
  content: "Right here feels like enough, without rushing to fix anything.",
  accepted: "Allowed to be yourself without performing or hiding parts.",
  steady: "Grounded through a tough moment without shutting down.",
};

export const emotionWheelData = () =>
  FEELINGS.map((f) => ({
    group: f.group,
    color: f.color,
    prompt: EMOTION_FAMILY_PROMPTS[f.group] || "",
    words: f.words.map((word) => ({
      word,
      family: f.group,
      color: f.color,
      meaning: EMOTION_MEANINGS[word] || "Notice where you feel this in your body.",
    })),
  }));

export const lookupEmotion = (word) => {
  const key = String(word || "").trim().toLowerCase();
  if (!key) return null;
  for (const f of FEELINGS) {
    const match = f.words.find((w) => w.toLowerCase() === key);
    if (match) {
      return {
        word: match,
        family: f.group,
        color: f.color,
        prompt: EMOTION_FAMILY_PROMPTS[f.group] || "",
        meaning: EMOTION_MEANINGS[match] || "",
      };
    }
  }
  return null;
};

// ---- Actions inspiration (inspired by the five love languages) ----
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
