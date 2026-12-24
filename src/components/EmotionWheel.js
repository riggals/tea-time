import React, { useMemo, useState } from "react";
import { View, Text, Pressable } from "react-native";
import { C, MONO, SANS } from "../theme";
import { emotionWheelData, lookupEmotion } from "../content";

/**
 * Accessible native fallback for the interactive Emotion Wheel (when react-native-svg
 * isn't installed). Shares the exact same taxonomy, multi-select, focus filter, and
 * plain-language meaning nudges as EmotionWheel.web.js.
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
    () => new Set(selected.map((w) => String(w).toLowerCase())),
    [selected]
  );

  const visibleFamilies = focusedFamily
    ? families.filter((f) => f.group === focusedFamily)
    : families;
  const activeInfo = lastWord ? lookupEmotion(lastWord) : null;

  return (
    <View>
      {/* family ring pills */}
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginBottom: 12 }}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ selected: !focusedFamily }}
          onPress={() => setFocusedFamily(null)}
          style={{
            minHeight: 38,
            paddingHorizontal: 13,
            borderRadius: 999,
            justifyContent: "center",
            backgroundColor: !focusedFamily ? C.ink : C.surface,
            borderWidth: 1,
            borderColor: !focusedFamily ? C.ink : C.line,
          }}
        >
          <Text style={{ fontFamily: SANS, fontSize: 13, fontWeight: "600", color: !focusedFamily ? "#FFFFFF" : C.ink }}>
            All families
          </Text>
        </Pressable>
        {families.map((fam) => {
          const on = focusedFamily === fam.group;
          return (
            <Pressable
              key={fam.group}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              onPress={() => setFocusedFamily(on ? null : fam.group)}
              style={{
                minHeight: 38,
                paddingHorizontal: 13,
                borderRadius: 999,
                justifyContent: "center",
                backgroundColor: on ? fam.color : C.surface,
                borderWidth: 1,
                borderColor: on ? fam.color : C.line,
              }}
            >
              <Text style={{ fontFamily: SANS, fontSize: 13, fontWeight: "600", color: on ? "#FFFFFF" : fam.color }}>
                {fam.group}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {visibleFamilies.map((fam) => (
        <View
          key={fam.group}
          style={{
            backgroundColor: C.surface,
            borderWidth: 1,
            borderColor: C.line,
            borderLeftWidth: 4,
            borderLeftColor: fam.color,
            borderRadius: 14,
            padding: 13,
            marginBottom: 10,
          }}
        >
          <Text style={{ fontFamily: MONO, fontSize: 10.5, fontWeight: "700", letterSpacing: 1.3, color: fam.color }}>
            {fam.group.toUpperCase()}
          </Text>
          <Text style={{ fontFamily: SANS, fontSize: 13.5, lineHeight: 19, color: C.soft, marginTop: 3 }}>
            {fam.prompt}
          </Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 7, marginTop: 9 }}>
            {fam.words.map((w) => {
              const on = selectedSet.has(w.word.toLowerCase());
              return (
                <Pressable
                  key={w.word}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                  onPress={() => {
                    setLastWord(w.word);
                    onToggle?.(w.word);
                  }}
                  style={{
                    minHeight: 40,
                    paddingHorizontal: 13,
                    borderRadius: 999,
                    backgroundColor: on ? fam.color : C.porcelain,
                    borderWidth: 1,
                    borderColor: on ? fam.color : C.line,
                    justifyContent: "center",
                  }}
                >
                  <Text style={{ fontFamily: SANS, fontSize: 14, fontWeight: on ? "700" : "500", color: on ? "#FFFFFF" : C.ink }}>
                    {w.word}
                  </Text>
                </Pressable>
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
          <Text style={{ fontFamily: MONO, fontSize: 10, fontWeight: "700", letterSpacing: 1.2, color: C.warn }}>
            {activeInfo.family.toUpperCase()} · {activeInfo.word.toUpperCase()}
          </Text>
          <Text style={{ fontFamily: SANS, fontSize: 14, lineHeight: 19.5, color: C.ink, marginTop: 3 }}>
            {activeInfo.meaning}
          </Text>
        </View>
      ) : null}
    </View>
  );
}
