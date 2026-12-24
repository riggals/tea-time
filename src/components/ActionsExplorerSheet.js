import React, { useMemo, useState } from "react";
import { View, Text, Pressable } from "react-native";
import { C, MONO, SANS } from "../theme";
import { actionIdeasFor } from "../content";
import { kindById } from "../relationships";
import { shareText } from "../platform/share";
import ExplorerSheet from "./ExplorerSheet";

/**
 * A — Actions explorer inspired by the five love languages.
 * Adapts wording warmly for partner, family, friend, and co-parent relationships.
 */
export default function ActionsExplorerSheet({
  visible,
  kind = "partner",
  onClose,
  onUseActionInLog,
}) {
  const categories = useMemo(() => actionIdeasFor(kind), [kind]);
  const [selectedId, setSelectedId] = useState("all");
  const [expanded, setExpanded] = useState(() => new Set(["words", "time", "service", "gestures", "presence"]));
  const [copiedKey, setCopiedKey] = useState("");

  const visibleCats =
    selectedId === "all" ? categories : categories.filter((c) => c.id === selectedId);

  const toggleExpand = (id) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleCopy = async (key, text) => {
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        await shareText(text, "Action idea");
      }
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((cur) => (cur === key ? "" : cur)), 1800);
    } catch {
      setCopiedKey("");
    }
  };

  const kindLabel = kindById(kind).label;

  return (
    <ExplorerSheet
      visible={visible}
      eyebrow={`A · Actions · ${kindLabel}`}
      eyebrowColor={C.A}
      title="Action ideas"
      subtitle="Inspired by the five love languages — pick one small, specific action that would actually land well this week."
      onClose={onClose}
    >
      {/* ask + offer framing note */}
      <View
        style={{
          backgroundColor: C.honey,
          borderWidth: 1,
          borderColor: C.line,
          borderRadius: 12,
          paddingVertical: 10,
          paddingHorizontal: 13,
          marginBottom: 12,
        }}
      >
        <Text style={{ fontFamily: SANS, fontSize: 13.5, lineHeight: 19, color: C.ink }}>
          In the Actions step, name{" "}
          <Text style={{ fontWeight: "700" }}>one action you're asking for</Text> and{" "}
          <Text style={{ fontWeight: "700" }}>one small action you'll offer</Text>. Smaller and
          specific beats vague promises every time.
        </Text>
      </View>

      {/* category filter chips */}
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginBottom: 14 }}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ selected: selectedId === "all" }}
          onPress={() => setSelectedId("all")}
          style={{
            minHeight: 36,
            paddingHorizontal: 12,
            borderRadius: 999,
            justifyContent: "center",
            backgroundColor: selectedId === "all" ? C.ink : C.surface,
            borderWidth: 1,
            borderColor: selectedId === "all" ? C.ink : C.line,
          }}
        >
          <Text style={{ fontFamily: SANS, fontSize: 13, fontWeight: "600", color: selectedId === "all" ? "#FFFFFF" : C.ink }}>
            All 5
          </Text>
        </Pressable>
        {categories.map((cat) => {
          const on = selectedId === cat.id;
          return (
            <Pressable
              key={cat.id}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              onPress={() => {
                setSelectedId(cat.id);
                setExpanded((prev) => new Set(prev).add(cat.id));
              }}
              style={{
                minHeight: 36,
                paddingHorizontal: 12,
                borderRadius: 999,
                justifyContent: "center",
                backgroundColor: on ? cat.accent : C.surface,
                borderWidth: 1,
                borderColor: on ? cat.accent : C.line,
              }}
            >
              <Text style={{ fontFamily: SANS, fontSize: 13, fontWeight: "600", color: on ? "#FFFFFF" : cat.accent }}>
                {cat.shortLabel}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* expandable category cards */}
      {visibleCats.map((cat) => {
        const isOpen = selectedId !== "all" || expanded.has(cat.id);
        return (
          <View
            key={cat.id}
            style={{
              backgroundColor: C.surface,
              borderWidth: 1,
              borderColor: C.line,
              borderRadius: 16,
              marginBottom: 12,
              overflow: "hidden",
            }}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: isOpen }}
              onPress={() => {
                if (selectedId === "all") toggleExpand(cat.id);
              }}
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                backgroundColor: cat.tint,
                paddingVertical: 12,
                paddingHorizontal: 14,
                borderBottomWidth: isOpen ? 1 : 0,
                borderBottomColor: C.line,
              }}
            >
              <View style={{ flex: 1, paddingRight: 10 }}>
                <Text style={{ fontFamily: SANS, fontSize: 16.5, fontWeight: "700", color: cat.accent }}>
                  {cat.title}
                </Text>
                <Text style={{ fontFamily: SANS, fontSize: 13.5, lineHeight: 19, color: C.soft, marginTop: 2 }}>
                  {cat.prompt}
                </Text>
              </View>
              {selectedId === "all" ? (
                <Text style={{ fontFamily: MONO, fontSize: 12, fontWeight: "700", color: cat.accent }}>
                  {isOpen ? "−" : "+"}
                </Text>
              ) : null}
            </Pressable>

            {isOpen ? (
              <View style={{ padding: 12, gap: 8 }}>
                {cat.ideas.map((idea, idx) => {
                  const key = `${cat.id}:${idx}`;
                  const isCopied = copiedKey === key;
                  return (
                    <View
                      key={key}
                      style={{
                        backgroundColor: C.porcelain,
                        borderWidth: 1,
                        borderColor: C.line,
                        borderRadius: 12,
                        padding: 12,
                      }}
                    >
                      <Text style={{ fontFamily: SANS, fontSize: 14.5, lineHeight: 20.5, color: C.ink }}>
                        {idea}
                      </Text>
                      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 9 }}>
                        <Pressable
                          accessibilityRole="button"
                          onPress={() => onUseActionInLog?.(idea, cat.title)}
                          style={({ pressed }) => ({
                            minHeight: 38,
                            paddingHorizontal: 12,
                            borderRadius: 9,
                            backgroundColor: C.steep,
                            justifyContent: "center",
                            opacity: pressed ? 0.78 : 1,
                          })}
                        >
                          <Text style={{ fontFamily: SANS, fontSize: 13, fontWeight: "600", color: "#FFFFFF" }}>
                            Use in quick log
                          </Text>
                        </Pressable>
                        <Pressable
                          accessibilityRole="button"
                          onPress={() => handleCopy(key, idea)}
                          style={({ pressed }) => ({
                            minHeight: 38,
                            paddingHorizontal: 12,
                            borderRadius: 9,
                            backgroundColor: C.surface,
                            borderWidth: 1,
                            borderColor: C.line,
                            justifyContent: "center",
                            opacity: pressed ? 0.72 : 1,
                          })}
                        >
                          <Text style={{ fontFamily: SANS, fontSize: 13, fontWeight: "600", color: C.ink }}>
                            {isCopied ? "Copied ✓" : "Copy idea"}
                          </Text>
                        </Pressable>
                      </View>
                    </View>
                  );
                })}
              </View>
            ) : null}
          </View>
        );
      })}
    </ExplorerSheet>
  );
}
