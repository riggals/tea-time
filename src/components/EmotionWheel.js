import React, { useMemo, useState } from "react";
import { View, Text, Pressable } from "react-native";
import { C, MONO, SANS } from "../theme";
import { emotionWheelData, lookupEmotion } from "../content";

/**
 * Native fallback for the 3-ring ISU Wheel of Emotions (6 core · 36 middle · 72 outer).
 */
export default function EmotionWheel({
  selected = [],
  onToggle,
  focusedFamily: controlledFamily,
  onFocusFamily,
  lastWord: controlledLastWord,
  onLastWord,
}) {
  const families = useMemo(() => emotionWheelData(), []);
  const [internalFamily, setInternalFamily] = useState(null);
  const [internalLast, setInternalLast] = useState(null);

  const focusedFamily = controlledFamily !== undefined ? controlledFamily : internalFamily;
  const setFocusedFamily = onFocusFamily || setInternalFamily;
  const lastWord = controlledLastWord !== undefined ? controlledLastWord : internalLast;
  const setLastWord = onLastWord || setInternalLast;

  const selectedSet = useMemo(
    () => new Set(selected.map((w) => String(w).trim().toLowerCase())),
    [selected]
  );

  const visibleFamilies = focusedFamily
    ? families.filter((f) => f.group === focusedFamily)
    : families;

  const activeInfo = lastWord ? lookupEmotion(lastWord) : null;

  return (
    <View style={{ width: "100%" }}>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginBottom: 12 }}>
        <Pressable
          accessibilityRole="button"
          onPress={() => setFocusedFamily(null)}
          style={{
            minHeight: 38,
            paddingHorizontal: 12,
            borderRadius: 999,
            backgroundColor: !focusedFamily ? C.ink : C.surface,
            borderWidth: 1,
            borderColor: !focusedFamily ? C.ink : C.line,
            justifyContent: "center",
          }}
        >
          <Text style={{ fontFamily: SANS, fontSize: 13, fontWeight: "600", color: !focusedFamily ? "#FFFFFF" : C.ink }}>
            All 6
          </Text>
        </Pressable>
        {families.map((fam) => {
          const on = focusedFamily === fam.group;
          return (
            <Pressable
              key={fam.id}
              accessibilityRole="button"
              onPress={() => setFocusedFamily(on ? null : fam.group)}
              style={{
                minHeight: 38,
                paddingHorizontal: 12,
                borderRadius: 999,
                backgroundColor: on ? fam.color : fam.ringOuter,
                borderWidth: 1,
                borderColor: on ? fam.color : fam.ringMid,
                justifyContent: "center",
              }}
            >
              <Text style={{ fontFamily: SANS, fontSize: 13, fontWeight: "700", color: on ? "#FFFFFF" : "#1A2322" }}>
                {fam.group}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {visibleFamilies.map((fam) => (
        <View
          key={fam.id}
          style={{
            backgroundColor: C.surface,
            borderWidth: 1,
            borderColor: C.line,
            borderLeftWidth: 4,
            borderLeftColor: fam.color,
            borderRadius: 12,
            padding: 12,
            marginBottom: 10,
          }}
        >
          <Text style={{ fontFamily: SANS, fontSize: 15.5, fontWeight: "700", color: fam.color }}>
            {fam.group}
          </Text>
          <Text style={{ fontFamily: SANS, fontSize: 13, lineHeight: 18, color: C.soft, marginTop: 2 }}>
            {fam.prompt}
          </Text>
          <View style={{ gap: 7, marginTop: 9 }}>
            {fam.middle.map((mid) => {
              const midOn = selectedSet.has(mid.word);
              return (
                <View
                  key={mid.id}
                  style={{
                    flexDirection: "row",
                    flexWrap: "wrap",
                    alignItems: "center",
                    gap: 6,
                    backgroundColor: fam.ringOuter,
                    borderRadius: 10,
                    padding: 7,
                  }}
                >
                  <Pressable
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: midOn }}
                    onPress={() => {
                      setLastWord(mid.id);
                      onToggle?.(mid.word);
                    }}
                    style={{
                      minHeight: 38,
                      paddingHorizontal: 12,
                      borderRadius: 999,
                      backgroundColor: midOn ? fam.color : fam.ringMid,
                      borderWidth: 1,
                      borderColor: fam.color,
                      justifyContent: "center",
                    }}
                  >
                    <Text style={{ fontFamily: SANS, fontSize: 13.5, fontWeight: "700", color: midOn ? "#FFFFFF" : "#1A2322" }}>
                      {mid.label}
                    </Text>
                  </Pressable>
                  {mid.outer.map((out) => {
                    const outOn = selectedSet.has(out.word);
                    return (
                      <Pressable
                        key={out.id}
                        accessibilityRole="checkbox"
                        accessibilityState={{ checked: outOn }}
                        onPress={() => {
                          setLastWord(out.id);
                          onToggle?.(out.word);
                        }}
                        style={{
                          minHeight: 38,
                          paddingHorizontal: 11,
                          borderRadius: 999,
                          backgroundColor: outOn ? fam.color : "#FFFFFF",
                          borderWidth: 1,
                          borderColor: outOn ? fam.color : fam.ringMid,
                          justifyContent: "center",
                        }}
                      >
                        <Text style={{ fontFamily: SANS, fontSize: 13, fontWeight: outOn ? "700" : "500", color: outOn ? "#FFFFFF" : "#1A2322" }}>
                          {out.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              );
            })}
          </View>
        </View>
      ))}

      {activeInfo ? (
        <View
          style={{
            marginTop: 6,
            backgroundColor: C.honey,
            borderWidth: 1,
            borderColor: C.line,
            borderRadius: 12,
            paddingVertical: 10,
            paddingHorizontal: 13,
          }}
        >
          <Text style={{ fontFamily: MONO, fontSize: 10, fontWeight: "700", letterSpacing: 1.1, color: C.warn }}>
            {(activeInfo.path || [activeInfo.family, activeInfo.label || activeInfo.word]).join(" › ").toUpperCase()}
          </Text>
          <Text style={{ fontFamily: SANS, fontSize: 14, lineHeight: 19.5, color: C.ink, marginTop: 3 }}>
            {activeInfo.meaning}
          </Text>
        </View>
      ) : null}
    </View>
  );
}
