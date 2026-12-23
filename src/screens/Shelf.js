import React from "react";
import { View, Text, Image, Pressable } from "react-native";
import { C, MONO, SANS } from "../theme";
import { Eyebrow, Display, Body, Btn, Divider } from "../ui";
import {
  GLAZES,
  isUnlocked,
  unlockedCount,
  cupsFinished,
  towardNextCup,
  SESSIONS_PER_CUP,
} from "../cups";

function CupTile({ glaze, unlocked, picked, onPress, size = 86 }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !unlocked, selected: !!picked }}
      accessibilityLabel={unlocked ? glaze.name : "Locked cup"}
      onPress={unlocked ? onPress : undefined}
      style={({ pressed }) => ({
        width: "31%",
        marginBottom: 16,
        marginRight: "3.5%",
        alignItems: "center",
        opacity: pressed ? 0.7 : 1,
      })}
    >
      <View
        style={{
          width: "100%",
          paddingVertical: 12,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: picked ? C.steep : C.surface,
          borderWidth: 1,
          borderColor: picked ? C.steep : C.line,
          borderRadius: 12,
        }}
      >
        <Image
          source={glaze.img}
          style={{
            width: size,
            height: size * 0.78,
            resizeMode: "contain",
            opacity: unlocked ? 1 : 0.14,
          }}
        />
      </View>
      <Text
        style={{
          fontFamily: MONO,
          fontSize: 10.5,
          letterSpacing: 0.8,
          marginTop: 6,
          color: unlocked ? C.soft : C.locked,
        }}
      >
        {unlocked ? glaze.name.toUpperCase() : "LOCKED"}
      </Text>
    </Pressable>
  );
}

export default function Shelf({ sessions, names, cupA, cupB, setCup, back }) {
  const n = sessions.length;
  const finished = cupsFinished(n);
  const { done, left } = towardNextCup(n);
  const open = unlockedCount(n);
  const [side, setSide] = React.useState("a");

  return (
    <View style={{ paddingTop: 34 }}>
      <Btn tone="ghost" small onPress={back}>
        ← Back
      </Btn>

      <Eyebrow style={{ marginTop: 20 }}>The shelf</Eyebrow>
      <Display style={{ marginTop: 10 }}>
        {finished === 0
          ? "Three conversations fill a cup."
          : finished === 1
          ? "One cup finished."
          : `${finished} cups finished.`}
      </Display>
      <Body style={{ marginTop: 10, marginBottom: 20 }}>
        {finished === 0
          ? "Every three TEA times, you finish a cup together and a new glaze opens up. Nothing here is a score — it's just a record of showing up."
          : `Every three TEA times you finish another. ${left} more and the next glaze opens.`}
      </Body>

      {/* progress toward the next cup */}
      <View style={{ flexDirection: "row", marginBottom: 26 }}>
        {Array.from({ length: SESSIONS_PER_CUP }).map((_, i) => (
          <View
            key={i}
            style={{
              flex: 1,
              height: 6,
              marginRight: i < SESSIONS_PER_CUP - 1 ? 5 : 0,
              backgroundColor: i < done ? C.A : "rgba(0,0,0,0.08)",
              borderRadius: 3,
            }}
          />
        ))}
      </View>

      <Divider />

      {/* whose cup are we choosing */}
      <View style={{ flexDirection: "row", marginTop: 22, marginBottom: 16 }}>
        {[
          ["a", names?.a || "Partner A"],
          ["b", names?.b || "Partner B"],
        ].map(([k, label]) => {
          const on = side === k;
          return (
            <Pressable
              key={k}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              onPress={() => setSide(k)}
              style={{
                minHeight: 44,
                justifyContent: "center",
                paddingVertical: 10,
                paddingHorizontal: 16,
                marginRight: 8,
                backgroundColor: on ? C.steep : "transparent",
                borderWidth: 1,
                borderColor: on ? C.steep : C.line,
                borderRadius: 12,
              }}
            >
              <Text
                style={{
                  fontFamily: SANS,
                  fontSize: 14.5,
                  fontWeight: on ? "600" : "400",
                  color: on ? "#fff" : C.soft,
                }}
              >
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Body size={14.5} style={{ marginBottom: 16 }}>
        Pick a cup. You each choose your own — they show up on your home screen and in every session.
      </Body>

      <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
        {GLAZES.map((g, i) => (
          <CupTile
            key={g.id}
            glaze={g}
            unlocked={isUnlocked(i, n)}
            picked={(side === "a" ? cupA : cupB) === g.id}
            onPress={() => setCup(side, g.id)}
          />
        ))}
      </View>

      <Body size={13.5} style={{ marginTop: 4, marginBottom: 24 }}>
        {`${open} of ${GLAZES.length} glazes open.`}
      </Body>
    </View>
  );
}
