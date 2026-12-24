import React, { useEffect, useState } from "react";
import { View, Text, Pressable } from "react-native";
import { C, MONO, SANS } from "../theme";
import { colorForFeeling } from "../content";
import { shareText } from "../platform/share";
import ExplorerSheet from "./ExplorerSheet";
import EmotionWheel from "./EmotionWheel";

/**
 * E — Emotions explorer sheet wrapping the dynamic interactive EmotionWheel.
 * Supports multi-select, copy list, and handing selected emotions straight into Manual Quick-Log.
 */
export default function EmotionWheelSheet({
  visible,
  initialSelected = [],
  pickingForManual = false,
  onClose,
  onUseEmotions,
}) {
  const [selected, setSelected] = useState(initialSelected);
  const [focusedFamily, setFocusedFamily] = useState(null);
  const [lastWord, setLastWord] = useState(null);
  const [copiedMsg, setCopiedMsg] = useState("");

  useEffect(() => {
    if (visible) {
      setSelected(Array.isArray(initialSelected) ? [...initialSelected] : []);
      setFocusedFamily(null);
      setLastWord(null);
      setCopiedMsg("");
    }
  }, [visible, initialSelected]);

  const toggleWord = (word) => {
    setCopiedMsg("");
    setSelected((prev) =>
      prev.includes(word) ? prev.filter((w) => w !== word) : [...prev, word]
    );
  };

  const handleCopy = async () => {
    if (!selected.length) return;
    const text = selected.join(", ");
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        setCopiedMsg("Copied list");
        return;
      }
      await shareText(text, "Emotions");
      setCopiedMsg("Ready to share");
    } catch {
      setCopiedMsg("Could not copy here");
    }
  };

  const footer = (
    <View>
      {/* selected chips bar */}
      <View style={{ marginBottom: 10 }}>
        {selected.length > 0 ? (
          <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 6 }}>
            <Text style={{ fontFamily: MONO, fontSize: 10, color: C.soft, letterSpacing: 1, marginRight: 2 }}>
              SELECTED ({selected.length})
            </Text>
            {selected.map((word) => {
              const col = colorForFeeling(word);
              return (
                <Pressable
                  key={word}
                  accessibilityRole="button"
                  accessibilityLabel={`Remove ${word}`}
                  onPress={() => toggleWord(word)}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    paddingHorizontal: 10,
                    paddingVertical: 5,
                    borderRadius: 999,
                    backgroundColor: col,
                  }}
                >
                  <Text style={{ fontFamily: SANS, fontSize: 12.5, fontWeight: "600", color: "#FFFFFF" }}>
                    {word} ×
                  </Text>
                </Pressable>
              );
            })}
            <Pressable
              accessibilityRole="button"
              onPress={() => setSelected([])}
              style={{ paddingHorizontal: 6, paddingVertical: 4 }}
            >
              <Text style={{ fontFamily: MONO, fontSize: 10, color: C.soft }}>CLEAR</Text>
            </Pressable>
          </View>
        ) : (
          <Text style={{ fontFamily: SANS, fontSize: 13, color: C.soft }}>
            Tap any slice or feeling chip to select one or more emotions.
          </Text>
        )}
      </View>

      {copiedMsg ? (
        <Text style={{ fontFamily: MONO, fontSize: 11, color: C.ink, marginBottom: 8 }}>
          {copiedMsg.toUpperCase()}
        </Text>
      ) : null}

      <View style={{ flexDirection: "row", gap: 8 }}>
        <Pressable
          accessibilityRole="button"
          onPress={() => onUseEmotions?.(selected)}
          style={({ pressed }) => ({
            flex: 1,
            minHeight: 46,
            borderRadius: 12,
            backgroundColor: C.steep,
            alignItems: "center",
            justifyContent: "center",
            paddingHorizontal: 14,
            opacity: pressed ? 0.78 : 1,
          })}
        >
          <Text style={{ fontFamily: SANS, fontSize: 15, fontWeight: "600", color: "#FFFFFF" }}>
            {pickingForManual
              ? selected.length
                ? `Use ${selected.length} emotion${selected.length === 1 ? "" : "s"}`
                : "Back to log"
              : selected.length
              ? "Use in a quick log"
              : "Log off-phone"}
          </Text>
        </Pressable>
        {selected.length > 0 ? (
          <Pressable
            accessibilityRole="button"
            onPress={handleCopy}
            style={({ pressed }) => ({
              minHeight: 46,
              borderRadius: 12,
              backgroundColor: C.surface,
              borderWidth: 1,
              borderColor: C.line,
              alignItems: "center",
              justifyContent: "center",
              paddingHorizontal: 14,
              opacity: pressed ? 0.75 : 1,
            })}
          >
            <Text style={{ fontFamily: SANS, fontSize: 14, fontWeight: "600", color: C.ink }}>
              Copy list
            </Text>
          </Pressable>
        ) : (
          <Pressable
            accessibilityRole="button"
            onPress={onClose}
            style={({ pressed }) => ({
              minHeight: 46,
              borderRadius: 12,
              backgroundColor: C.surface,
              borderWidth: 1,
              borderColor: C.line,
              alignItems: "center",
              justifyContent: "center",
              paddingHorizontal: 16,
              opacity: pressed ? 0.75 : 1,
            })}
          >
            <Text style={{ fontFamily: SANS, fontSize: 14, fontWeight: "600", color: C.ink }}>
              Done
            </Text>
          </Pressable>
        )}
      </View>
    </View>
  );

  return (
    <ExplorerSheet
      visible={visible}
      eyebrow="E · Emotions"
      eyebrowColor={C.E}
      title="Emotion wheel"
      subtitle="Sometimes it's easier to pick an emotion from a chart. Tap a family to zoom in and see what sits underneath."
      onClose={onClose}
      footer={footer}
      maxWidth={540}
    >
      <EmotionWheel
        selected={selected}
        onToggle={toggleWord}
        focusedFamily={focusedFamily}
        onFocusFamily={setFocusedFamily}
        lastWord={lastWord}
        onLastWord={setLastWord}
      />
    </ExplorerSheet>
  );
}
