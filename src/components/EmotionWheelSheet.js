import React, { useEffect, useState } from "react";
import { View, Text, Pressable, Linking, Platform } from "react-native";
import { C, MONO, SANS } from "../theme";
import { ISU_WHEEL_SOURCE, colorForFeeling } from "../content";
import { shareText } from "../platform/share";
import ExplorerSheet from "./ExplorerSheet";
import EmotionWheel from "./EmotionWheel";

/**
 * E — Emotions explorer sheet wrapping the dynamic 3-ring ISU Emotion Wheel.
 * Supports per-person attribution when opened from Quick Log (or via the footer switcher),
 * multi-select, copy list, and quiet handout source credit.
 */
export default function EmotionWheelSheet({
  visible,
  initialSelected = [],
  pickingForManual = false,
  targetSide = "a",
  personNames = { a: "Partner A", b: "Partner B" },
  onClose,
  onUseEmotions,
}) {
  const [selected, setSelected] = useState(initialSelected);
  const [side, setSide] = useState(targetSide === "b" ? "b" : "a");
  const [focusedFamily, setFocusedFamily] = useState(null);
  const [lastWord, setLastWord] = useState(null);
  const [copiedMsg, setCopiedMsg] = useState("");

  useEffect(() => {
    if (visible) {
      setSelected(Array.isArray(initialSelected) ? [...initialSelected] : []);
      setSide(targetSide === "b" ? "b" : "a");
      setFocusedFamily(null);
      setLastWord(null);
      setCopiedMsg("");
    }
  }, [visible, initialSelected, targetSide]);

  const toggleWord = (word) => {
    const clean = String(word || "").trim().toLowerCase();
    if (!clean) return;
    setCopiedMsg("");
    setSelected((prev) => {
      const exists = prev.some((w) => String(w).trim().toLowerCase() === clean);
      return exists
        ? prev.filter((w) => String(w).trim().toLowerCase() !== clean)
        : [...prev, clean];
    });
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

  const openSource = () => {
    if (Platform.OS === "web" && typeof window !== "undefined") {
      window.open(ISU_WHEEL_SOURCE.url, "_blank", "noopener,noreferrer");
    } else {
      Linking.openURL(ISU_WHEEL_SOURCE.url).catch(() => {});
    }
  };

  const nameA = personNames?.a || "Partner A";
  const nameB = personNames?.b || "Partner B";
  const activeName = (pickingForManual ? (targetSide === "b" ? nameB : nameA) : (side === "b" ? nameB : nameA));
  const useSide = pickingForManual ? (targetSide === "b" ? "b" : "a") : side;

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
            Tap any family slice to zoom in, then pick one or more emotions.
          </Text>
        )}
      </View>

      {/* Standalone person switcher so Quick Log pre-populates the right person */}
      {!pickingForManual ? (
        <View style={{ flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 6, marginBottom: 10 }}>
          <Text style={{ fontFamily: MONO, fontSize: 10, color: C.soft, letterSpacing: 1, marginRight: 2 }}>
            FOR
          </Text>
          {[
            { k: "a", label: nameA, color: C.steep },
            { k: "b", label: nameB, color: C.T },
          ].map((opt) => {
            const on = side === opt.k;
            return (
              <Pressable
                key={opt.k}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                onPress={() => setSide(opt.k)}
                style={{
                  minHeight: 34,
                  paddingHorizontal: 12,
                  borderRadius: 999,
                  backgroundColor: on ? opt.color : C.surface,
                  borderWidth: 1,
                  borderColor: on ? opt.color : C.line,
                  justifyContent: "center",
                }}
              >
                <Text style={{ fontFamily: SANS, fontSize: 13, fontWeight: "600", color: on ? "#FFFFFF" : C.ink }}>
                  {opt.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}

      {copiedMsg ? (
        <Text style={{ fontFamily: MONO, fontSize: 11, color: C.ink, marginBottom: 8 }}>
          {copiedMsg.toUpperCase()}
        </Text>
      ) : null}

      <View style={{ flexDirection: "row", gap: 8 }}>
        <Pressable
          accessibilityRole="button"
          onPress={() => onUseEmotions?.(selected, useSide)}
          style={({ pressed }) => ({
            flex: 1,
            minHeight: 46,
            borderRadius: 12,
            backgroundColor: useSide === "b" ? C.T : C.steep,
            alignItems: "center",
            justifyContent: "center",
            paddingHorizontal: 14,
            opacity: pressed ? 0.78 : 1,
          })}
        >
          <Text style={{ fontFamily: SANS, fontSize: 14.5, fontWeight: "600", color: "#FFFFFF" }}>
            {pickingForManual
              ? selected.length
                ? `Use for ${activeName} (${selected.length})`
                : `Back to log`
              : selected.length
              ? `Add to ${activeName}'s log`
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
      eyebrow={pickingForManual ? `E · Emotions · For ${activeName}` : "E · Emotions"}
      eyebrowColor={C.E}
      title={pickingForManual ? `Picking emotions for ${activeName}` : "Emotion wheel"}
      subtitle="Sometimes it's easier to pick an emotion from a chart. Tap a core family to zoom in and explore all three rings."
      onClose={onClose}
      footer={footer}
      maxWidth={560}
    >
      <EmotionWheel
        selected={selected}
        onToggle={toggleWord}
        focusedFamily={focusedFamily}
        onFocusFamily={setFocusedFamily}
        lastWord={lastWord}
        onLastWord={setLastWord}
      />

      {/* Quiet source credit strictly matching the handout */}
      <View
        style={{
          marginTop: 14,
          paddingTop: 10,
          borderTopWidth: 1,
          borderTopColor: C.line,
        }}
      >
        <Text style={{ fontFamily: SANS, fontSize: 12, lineHeight: 17, color: C.soft }}>
          Referenced from the{" "}
          <Text
            accessibilityRole="link"
            onPress={openSource}
            style={{ color: C.ink, fontWeight: "600", textDecorationLine: "underline" }}
          >
            {ISU_WHEEL_SOURCE.organization} — {ISU_WHEEL_SOURCE.title}
          </Text>{" "}
          ({ISU_WHEEL_SOURCE.handoutNote}).
        </Text>
      </View>
    </ExplorerSheet>
  );
}
