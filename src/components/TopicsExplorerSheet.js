import React, { useMemo, useState } from "react";
import { View, Text, Pressable, TextInput } from "react-native";
import { C, MONO, SANS } from "../theme";
import { topicsFor } from "../content";
import { kindById } from "../relationships";
import ExplorerSheet from "./ExplorerSheet";

/**
 * T — Thoughts explorer.
 * Reuses the exact topic groups and prompts from src/content.js (same source as Session Step 1).
 */
export default function TopicsExplorerSheet({
  visible,
  kind = "partner",
  onClose,
  onStartWithTopic,
  onQuickLogWithTopic,
}) {
  const groups = useMemo(() => topicsFor(kind), [kind]);
  const allTopics = useMemo(
    () =>
      groups.flatMap((g) =>
        g.items.map((item) => ({
          cat: g.cat,
          tier: g.tier || null,
          text: item,
        }))
      ),
    [groups]
  );

  const [selectedCat, setSelectedCat] = useState("All");
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState(null);

  const catNames = useMemo(
    () => ["All", ...Array.from(new Set(groups.map((g) => g.cat)))],
    [groups]
  );

  const filteredGroups = useMemo(() => {
    const q = query.trim().toLowerCase();
    return groups
      .filter((g) => selectedCat === "All" || g.cat === selectedCat)
      .map((g) => ({
        ...g,
        items: q
          ? g.items.filter((it) => it.toLowerCase().includes(q) || g.cat.toLowerCase().includes(q))
          : g.items,
      }))
      .filter((g) => g.items.length > 0);
  }, [groups, selectedCat, query]);

  const shuffleTopic = () => {
    const pool = filteredGroups.flatMap((g) => g.items.map((text) => ({ cat: g.cat, text })));
    const source = pool.length ? pool : allTopics;
    if (!source.length) return;
    if (source.length === 1) {
      setPicked(source[0]);
      return;
    }
    const candidates = source.filter((item) => item.text !== picked?.text);
    const next = candidates[Math.floor(Math.random() * candidates.length)] || source[0];
    setPicked(next);
  };

  const resetAndClose = () => {
    setQuery("");
    setSelectedCat("All");
    setPicked(null);
    onClose?.();
  };

  const handleStart = (text) => {
    setQuery("");
    setSelectedCat("All");
    setPicked(null);
    onStartWithTopic?.(text);
  };

  const handleQuickLog = (text) => {
    setQuery("");
    setSelectedCat("All");
    setPicked(null);
    onQuickLogWithTopic?.(text);
  };

  const totalCount = allTopics.length;
  const kindLabel = kindById(kind).label;

  return (
    <ExplorerSheet
      visible={visible}
      eyebrow={`T · Thoughts · ${kindLabel}`}
      eyebrowColor={C.T}
      title="Conversation topics"
      subtitle={`${totalCount} prompts tailored for ${kindLabel.toLowerCase()} conversations. Tap any topic to start TEA Time with it ready.`}
      onClose={resetAndClose}
    >
      {/* search + random shuffle row */}
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 10 }}>
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search topics…"
          placeholderTextColor={C.placeholder}
          accessibilityLabel="Search conversation topics"
          style={{
            flex: 1,
            minHeight: 44,
            backgroundColor: C.surface,
            borderWidth: 1,
            borderColor: C.line,
            borderRadius: 12,
            paddingHorizontal: 14,
            paddingVertical: 10,
            fontFamily: SANS,
            fontSize: 15,
            color: C.ink,
          }}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Pick a random topic"
          onPress={shuffleTopic}
          style={({ pressed }) => ({
            minHeight: 44,
            paddingHorizontal: 14,
            borderRadius: 12,
            backgroundColor: C.Tbg,
            borderWidth: 1,
            borderColor: "rgba(20, 114, 160, 0.28)",
            justifyContent: "center",
            alignItems: "center",
            opacity: pressed ? 0.72 : 1,
          })}
        >
          <Text style={{ fontFamily: SANS, fontSize: 13.5, fontWeight: "700", color: C.T }}>
            Shuffle
          </Text>
        </Pressable>
      </View>

      {/* highlighted random pick */}
      {picked ? (
        <View
          style={{
            backgroundColor: C.Tbg,
            borderWidth: 1,
            borderColor: "rgba(20, 114, 160, 0.3)",
            borderLeftWidth: 4,
            borderLeftColor: C.T,
            borderRadius: 14,
            padding: 14,
            marginBottom: 12,
          }}
        >
          <Text style={{ fontFamily: MONO, fontSize: 10, letterSpacing: 1.2, color: C.T }}>
            {picked.cat.toUpperCase()} · RANDOM PICK
          </Text>
          <Text
            style={{
              fontFamily: SANS,
              fontSize: 16.5,
              fontWeight: "700",
              lineHeight: 22,
              color: C.ink,
              marginTop: 5,
            }}
          >
            {picked.text}
          </Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 10 }}>
            <Pressable
              accessibilityRole="button"
              onPress={() => handleStart(picked.text)}
              style={({ pressed }) => ({
                minHeight: 44,
                paddingHorizontal: 14,
                borderRadius: 10,
                backgroundColor: C.steep,
                justifyContent: "center",
                opacity: pressed ? 0.78 : 1,
              })}
            >
              <Text style={{ fontFamily: SANS, fontSize: 14, fontWeight: "600", color: "#FFFFFF" }}>
                Start TEA Time
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={shuffleTopic}
              style={({ pressed }) => ({
                minHeight: 44,
                paddingHorizontal: 12,
                borderRadius: 10,
                backgroundColor: C.surface,
                borderWidth: 1,
                borderColor: C.line,
                justifyContent: "center",
                opacity: pressed ? 0.75 : 1,
              })}
            >
              <Text style={{ fontFamily: SANS, fontSize: 13.5, fontWeight: "600", color: C.ink }}>
                Pick another
              </Text>
            </Pressable>
          </View>
        </View>
      ) : null}

      {/* category filter chips */}
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginBottom: 14 }}>
        {catNames.map((cat) => {
          const active = selectedCat === cat;
          return (
            <Pressable
              key={cat}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              onPress={() => setSelectedCat(cat)}
              style={({ pressed }) => ({
                minHeight: 36,
                paddingHorizontal: 12,
                paddingVertical: 6,
                borderRadius: 999,
                backgroundColor: active ? C.T : C.surface,
                borderWidth: 1,
                borderColor: active ? C.T : C.line,
                justifyContent: "center",
                opacity: pressed ? 0.75 : 1,
              })}
            >
              <Text
                style={{
                  fontFamily: SANS,
                  fontSize: 13,
                  fontWeight: active ? "700" : "500",
                  color: active ? "#FFFFFF" : C.ink,
                }}
              >
                {cat}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* grouped topics matching Session Step 1 */}
      {filteredGroups.length === 0 ? (
        <View
          style={{
            backgroundColor: C.surface,
            borderWidth: 1,
            borderColor: C.line,
            borderRadius: 14,
            padding: 18,
            alignItems: "center",
          }}
        >
          <Text style={{ fontFamily: SANS, fontSize: 15, color: C.soft, textAlign: "center" }}>
            No matching topics — try another word or start with your own.
          </Text>
          {query.trim() ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => handleStart(query.trim())}
              style={{
                marginTop: 12,
                minHeight: 44,
                paddingHorizontal: 16,
                borderRadius: 12,
                backgroundColor: C.steep,
                justifyContent: "center",
              }}
            >
              <Text style={{ fontFamily: SANS, fontSize: 14, fontWeight: "600", color: "#FFFFFF" }}>
                Use “{query.trim()}”
              </Text>
            </Pressable>
          ) : null}
        </View>
      ) : (
        filteredGroups.map((g, gi) => (
          <View key={g.cat + gi} style={{ marginBottom: 16 }}>
            <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 7 }}>
              <Text
                style={{
                  fontFamily: MONO,
                  fontSize: 10.5,
                  fontWeight: "700",
                  letterSpacing: 1.4,
                  color: C.soft,
                }}
              >
                {g.cat.toUpperCase()}
              </Text>
              {g.tier === "starter" ? (
                <Text
                  style={{
                    fontFamily: MONO,
                    fontSize: 9.5,
                    letterSpacing: 1,
                    color: C.A,
                    marginLeft: 8,
                  }}
                >
                  STARTER
                </Text>
              ) : null}
            </View>
            {g.items.map((it) => (
              <View
                key={it}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  backgroundColor: C.surface,
                  borderWidth: 1,
                  borderColor: C.line,
                  borderRadius: 12,
                  marginBottom: 7,
                  overflow: "hidden",
                }}
              >
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Start TEA Time with topic: ${it}`}
                  onPress={() => handleStart(it)}
                  style={({ pressed }) => ({
                    flex: 1,
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                    minHeight: 48,
                    paddingVertical: 11,
                    paddingHorizontal: 14,
                    backgroundColor: pressed ? C.Tbg : C.surface,
                  })}
                >
                  <Text style={{ flex: 1, fontFamily: SANS, fontSize: 15, lineHeight: 20, color: C.ink, paddingRight: 10 }}>
                    {it}
                  </Text>
                  <Text style={{ fontFamily: MONO, fontSize: 10.5, fontWeight: "700", color: C.T }}>
                    START ›
                  </Text>
                </Pressable>
                {onQuickLogWithTopic ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Quick log off-phone talk about: ${it}`}
                    onPress={() => handleQuickLog(it)}
                    style={({ pressed }) => ({
                      minHeight: 48,
                      paddingHorizontal: 10,
                      borderLeftWidth: 1,
                      borderLeftColor: C.line,
                      justifyContent: "center",
                      backgroundColor: pressed ? C.porcelain : "transparent",
                    })}
                  >
                    <Text style={{ fontFamily: MONO, fontSize: 10, color: C.soft }}>LOG</Text>
                  </Pressable>
                ) : null}
              </View>
            ))}
          </View>
        ))
      )}
    </ExplorerSheet>
  );
}
