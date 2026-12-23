import React from "react";
import { View, Text, Pressable, Linking } from "react-native";
import { showDialog } from "../dialog";
import { C, MONO, SANS } from "../theme";
import { Eyebrow, Display, Body, Btn, Divider } from "../ui";

const OPENING = [
  "A few honest minutes beat an hour of keeping score.",
  "Most hard conversations don't go wrong because two people stopped caring. They go wrong because two people are talking at the same time about two different things — one reacting to what happened, the other defending what they meant.",
];

const BODY = [
  "TEA separates the signal from the noise. Thoughts first: what happened, and the story you built around it. Emotions second: what's actually underneath the frustration. Actions third: one concrete request, one thing you'll own yourself.",
  "Then the listener stops trying to be right long enough to say back what they heard. Not because you agree — because being understood is usually what lowers the temperature enough to solve anything.",
  "It isn't therapy, and it doesn't solve everything in one sitting. It's a small habit that keeps ordinary friction from hardening into quiet distance.",
];

const BOTH = [
  "This only works when both people want to hear each other. A conversation structure can hold space for two willing people. It cannot make an unwilling person listen, and it cannot fix neglect or contempt on one side.",
  "Show up curious. Name what you actually feel. Keep the promises you make — or shrink them until you can.",
];

const SUPPORT_RESOURCES = [
  {
    name: "National Domestic Violence Hotline (US)",
    detail: "Call 1-800-799-SAFE (7233) or text START to 88788. Free, confidential, 24/7.",
    url: "https://www.thehotline.org/",
    linkLabel: "thehotline.org",
  },
  {
    name: "988 Suicide & Crisis Lifeline (US & Canada)",
    detail: "Call or text 988 anytime for free, confidential support, 24/7.",
    url: "https://988lifeline.org/",
    linkLabel: "988lifeline.org",
  },
  {
    name: "Outside the US & Canada",
    detail: "Find free, confidential local crisis lines and support services by country.",
    url: "https://findahelpline.com/",
    linkLabel: "findahelpline.com",
  },
];

export default function Why({ back, onStart }) {
  const openLink = async (url) => {
    try {
      const ok = await Linking.canOpenURL(url);
      if (ok) await Linking.openURL(url);
      else showDialog("Could not open link", url);
    } catch {
      showDialog("Could not open link", url);
    }
  };

  return (
    <View style={{ paddingTop: 34 }}>
      <Btn tone="ghost" small onPress={back}>
        ← Back
      </Btn>

      <Eyebrow style={{ marginTop: 22 }}>Why this exists</Eyebrow>
      <Display style={{ marginTop: 10 }}>
        Because the conversations that matter most rarely have a shape.
      </Display>

      <View style={{ marginTop: 22 }}>
        {OPENING.map((p, i) => (
          <Body key={i} size={17} color={C.ink} style={{ marginBottom: 16 }}>
            {p}
          </Body>
        ))}
        {BODY.map((p, i) => (
          <Body key={i} size={16.5} style={{ marginBottom: 16 }}>
            {p}
          </Body>
        ))}
      </View>

      <Divider style={{ marginTop: 8 }} />

      <Display size={24} style={{ marginTop: 26, marginBottom: 14 }}>
        And it only works if both of you want it.
      </Display>
      {BOTH.map((p, i) => (
        <Body key={i} size={16.5} style={{ marginBottom: 16 }}>
          {p}
        </Body>
      ))}

      <View
        style={{
          marginTop: 26,
          marginBottom: 18,
          backgroundColor: C.honey,
          borderWidth: 1,
          borderColor: C.line,
          borderRadius: 16,
          padding: 20,
        }}
      >
        <Eyebrow color={C.warn}>Where this stops</Eyebrow>
        <Body size={16.5} color={C.ink} style={{ marginTop: 12 }}>
          None of this applies to a relationship where someone is being harmed. Effort is not the
          answer to abuse, and structure is not a substitute for safety.
        </Body>
        <Body size={16.5} color={C.soft} style={{ marginTop: 14 }}>
          If you are afraid of the person you're talking with, if you manage their moods to stay
          safe, or if saying something true out loud would put you at risk — this is not your tool,
          and the work described here is not yours to do. Please talk to someone who can actually
          help.
        </Body>
      </View>

      <View
        style={{
          marginBottom: 26,
          backgroundColor: C.surface,
          borderWidth: 1,
          borderColor: C.line,
          borderLeftWidth: 3,
          borderLeftColor: C.T,
          borderRadius: 12,
          padding: 18,
        }}
      >
        <Eyebrow color={C.T}>Support resources</Eyebrow>
        <Body size={14.5} style={{ marginTop: 8, marginBottom: 14 }}>
          Free, confidential people you can reach out to right now — whether you need safety
          planning, someone to talk to, or help outside the US.
        </Body>
        {SUPPORT_RESOURCES.map((r, i) => (
          <View
            key={r.name}
            style={{
              paddingVertical: 10,
              borderTopWidth: i === 0 ? 0 : 1,
              borderTopColor: C.line,
            }}
          >
            <Text style={{ fontFamily: SANS, fontSize: 15.5, fontWeight: "600", color: C.ink }}>
              {r.name}
            </Text>
            <Body size={14.5} style={{ marginTop: 3 }}>
              {r.detail}
            </Body>
            <Pressable
              accessibilityRole="link"
              accessibilityLabel={`Open ${r.name}`}
              onPress={() => openLink(r.url)}
              style={{ minHeight: 44, justifyContent: "center", alignSelf: "flex-start" }}
            >
              <Text
                style={{
                  fontFamily: MONO,
                  fontSize: 12,
                  color: C.T,
                  textDecorationLine: "underline",
                }}
              >
                {r.linkLabel}
              </Text>
            </Pressable>
          </View>
        ))}
      </View>

      <Body size={13.5} style={{ marginBottom: 24 }}>
        TEA Time is a conversation structure, not therapy, and it makes no claim to repair a
        relationship on its own.
      </Body>

      {onStart ? <Btn onPress={onStart}>Start a TEA time</Btn> : null}
      <View style={{ height: 24 }} />
    </View>
  );
}
