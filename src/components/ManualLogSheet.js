import React, { useEffect, useState } from "react";
import { View, Text, Pressable, TextInput, Platform } from "react-native";
import { C, MONO, SANS } from "../theme";
import { colorForFeeling } from "../content";
import { buildManualSession, localDateInputValue, parseLocalDateYMD } from "../domain";
import ExplorerSheet from "./ExplorerSheet";

const DURATION_OPTIONS = [
  { label: "Skip", value: 0 },
  { label: "10m", value: 10 },
  { label: "15m", value: 15 },
  { label: "20m", value: 20 },
  { label: "30m+", value: 30 },
];

const QUICK_FEELINGS = [
  "grateful",
  "close",
  "hopeful",
  "calm",
  "vulnerable",
  "anxious",
  "frustrated",
  "tired",
];

function shiftLocalDate(ymd, deltaDays) {
  const parsed = parseLocalDateYMD(ymd);
  const base = parsed.ok ? new Date(parsed.ts) : new Date();
  base.setDate(base.getDate() + deltaDays);
  return localDateInputValue(base.getTime());
}

function friendlyDateLabel(ymd) {
  const parsed = parseLocalDateYMD(ymd);
  if (!parsed.ok) return "";
  return new Date(parsed.ts).toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

function dedupeWords(list) {
  const seen = new Set();
  const out = [];
  for (const raw of Array.isArray(list) ? list : []) {
    const clean = typeof raw === "string" ? raw.trim().toLowerCase() : "";
    if (!clean || seen.has(clean)) continue;
    seen.add(clean);
    out.push(clean);
  }
  return out;
}

/**
 * Simple, fast off-phone manual TEA Time entry with per-person Thoughts, Emotions, and Actions.
 * Saves as a real shared session (manual: true) with populated turns[] so it counts toward
 * stats, Log, Patterns (zero double-counting), Open Promises, ShareRecapSheet exports,
 * E2EE sync, and JSON backups.
 */
export default function ManualLogSheet({
  visible,
  pair,
  A = "Partner A",
  B = "Partner B",
  prefill = null,
  externalEmotions = null,
  onClearExternalEmotions,
  onClose,
  onOpenWheel,
  onSave,
}) {
  const [dateStr, setDateStr] = useState(() => localDateInputValue());
  const [topic, setTopic] = useState("");
  const [minutes, setMinutes] = useState(0);

  const [thoughtsA, setThoughtsA] = useState("");
  const [feelingsA, setFeelingsA] = useState([]);
  const [actionA, setActionA] = useState("");

  const [thoughtsB, setThoughtsB] = useState("");
  const [feelingsB, setFeelingsB] = useState([]);
  const [actionB, setActionB] = useState("");

  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  // Initialize fresh form when opened with optional prefill
  useEffect(() => {
    if (!visible) return;
    setDateStr(prefill?.dateStr || localDateInputValue());
    setTopic(prefill?.topic || "");
    setMinutes(typeof prefill?.minutes === "number" ? prefill.minutes : 0);

    setThoughtsA(prefill?.thoughtsA || "");
    const initA = Array.isArray(prefill?.feelingsA)
      ? prefill.feelingsA
      : Array.isArray(prefill?.feelings)
      ? prefill.feelings
      : [];
    setFeelingsA(dedupeWords(initA));
    setActionA(prefill?.actionA || "");

    setThoughtsB(prefill?.thoughtsB || "");
    setFeelingsB(dedupeWords(Array.isArray(prefill?.feelingsB) ? prefill.feelingsB : []));
    setActionB(prefill?.actionB || "");

    setNote(prefill?.note || "");
    setError("");
    setSaving(false);
  }, [visible, prefill]);

  // Merge emotions returned from the Emotion Wheel strictly into the targeted person
  useEffect(() => {
    if (!visible || !externalEmotions) return;
    if (Array.isArray(externalEmotions)) {
      setFeelingsA(dedupeWords(externalEmotions));
    } else if (typeof externalEmotions === "object" && Array.isArray(externalEmotions.words)) {
      if (externalEmotions.side === "b") setFeelingsB(dedupeWords(externalEmotions.words));
      else setFeelingsA(dedupeWords(externalEmotions.words));
    }
    onClearExternalEmotions?.();
  }, [visible, externalEmotions, onClearExternalEmotions]);

  const toggleFeeling = (side, word) => {
    const clean = String(word || "").trim().toLowerCase();
    const updater = (prev) =>
      prev.includes(clean) ? prev.filter((x) => x !== clean) : [...prev, clean];
    if (side === "b") setFeelingsB(updater);
    else setFeelingsA(updater);
  };

  const handleSave = async () => {
    if (saving) return;
    setError("");
    const res = buildManualSession(
      {
        dateStr,
        topic,
        minutes,
        thoughtsA,
        feelingsA,
        actionA,
        thoughtsB,
        feelingsB,
        actionB,
        note,
      },
      pair
    );
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setSaving(true);
    try {
      await onSave?.(res.session);
    } catch (e) {
      setError(e?.message || "Could not save this entry. Please try again.");
      setSaving(false);
    }
  };

  const labelStyle = {
    fontFamily: MONO,
    fontSize: 10.5,
    fontWeight: "700",
    letterSpacing: 1.3,
    color: C.soft,
    marginBottom: 6,
  };

  const inputStyle = {
    minHeight: 44,
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: 12,
    paddingHorizontal: 13,
    paddingVertical: 10,
    fontFamily: SANS,
    fontSize: 15,
    color: C.ink,
  };

  const todayStr = localDateInputValue();
  const yestStr = shiftLocalDate(todayStr, -1);

  const renderPersonCard = ({
    side,
    name,
    accent,
    headerBg,
    thoughts,
    setThoughts,
    feelings,
    action,
    setAction,
  }) => {
    const chipPool = Array.from(new Set([...feelings, ...QUICK_FEELINGS]));
    return (
      <View
        key={side}
        style={{
          backgroundColor: C.surface,
          borderWidth: 1,
          borderColor: C.line,
          borderLeftWidth: 4,
          borderLeftColor: accent,
          borderRadius: 14,
          marginBottom: 14,
          overflow: "hidden",
        }}
      >
        {/* Person header bar */}
        <View
          style={{
            backgroundColor: headerBg,
            paddingVertical: 9,
            paddingHorizontal: 13,
            borderBottomWidth: 1,
            borderBottomColor: C.line,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: accent }} />
            <Text style={{ fontFamily: SANS, fontSize: 15.5, fontWeight: "700", color: C.ink }}>
              {name}
            </Text>
          </View>
          <Text style={{ fontFamily: MONO, fontSize: 10, letterSpacing: 1.1, color: C.soft }}>
            {side === "a" ? "PERSON A" : "PERSON B"}
          </Text>
        </View>

        <View style={{ padding: 13, gap: 12 }}>
          {/* Thoughts */}
          <View>
            <Text style={{ ...labelStyle, color: C.T, marginBottom: 5 }}>
              T · {name.toUpperCase()}'S THOUGHTS (OPTIONAL)
            </Text>
            <TextInput
              value={thoughts}
              onChangeText={setThoughts}
              placeholder={`${name}'s thoughts (optional)`}
              placeholderTextColor={C.placeholder}
              multiline
              style={{ ...inputStyle, minHeight: 56, textAlignVertical: "top", backgroundColor: C.porcelain }}
            />
          </View>

          {/* Emotions */}
          <View>
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: 6 }}>
              <Text style={{ ...labelStyle, color: C.E, marginBottom: 0 }}>
                E · {name.toUpperCase()}'S EMOTIONS{feelings.length ? ` (${feelings.length})` : ""}
              </Text>
              {onOpenWheel ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Pick emotions from wheel for ${name}`}
                  onPress={() => onOpenWheel(side, feelings)}
                  style={({ pressed }) => ({
                    minHeight: 36,
                    paddingHorizontal: 11,
                    borderRadius: 999,
                    backgroundColor: C.Ebg,
                    borderWidth: 1,
                    borderColor: C.Esoft,
                    justifyContent: "center",
                    opacity: pressed ? 0.72 : 1,
                  })}
                >
                  <Text style={{ fontFamily: SANS, fontSize: 12.5, fontWeight: "700", color: C.E }}>
                    Pick from wheel ›
                  </Text>
                </Pressable>
              ) : null}
            </View>

            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
              {chipPool.map((w) => {
                const on = feelings.includes(w);
                const col = colorForFeeling(w);
                return (
                  <Pressable
                    key={`${side}:${w}`}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: on }}
                    accessibilityLabel={`${name}: ${w}`}
                    onPress={() => toggleFeeling(side, w)}
                    style={{
                      minHeight: 36,
                      paddingHorizontal: 11,
                      borderRadius: 999,
                      backgroundColor: on ? col : C.porcelain,
                      borderWidth: 1,
                      borderColor: on ? col : C.line,
                      justifyContent: "center",
                    }}
                  >
                    <Text style={{ fontFamily: SANS, fontSize: 13, fontWeight: on ? "700" : "500", color: on ? "#FFFFFF" : C.ink }}>
                      {w}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Action / Promise */}
          <View>
            <Text style={{ ...labelStyle, color: C.A, marginBottom: 5 }}>
              A · {name.toUpperCase()}'S ACTION / PROMISE (OPTIONAL)
            </Text>
            <TextInput
              value={action}
              onChangeText={setAction}
              placeholder={`One small action ${name} offered or asked for…`}
              placeholderTextColor={C.placeholder}
              multiline
              style={{ ...inputStyle, minHeight: 54, textAlignVertical: "top", backgroundColor: C.porcelain }}
            />
          </View>
        </View>
      </View>
    );
  };

  const footer = (
    <View>
      {error ? (
        <View
          style={{
            backgroundColor: C.Ebg,
            borderWidth: 1,
            borderColor: C.Esoft,
            borderRadius: 10,
            paddingVertical: 8,
            paddingHorizontal: 12,
            marginBottom: 10,
          }}
        >
          <Text style={{ fontFamily: SANS, fontSize: 13.5, fontWeight: "600", color: C.E }}>
            {error}
          </Text>
        </View>
      ) : null}
      <View style={{ flexDirection: "row", gap: 8 }}>
        <Pressable
          accessibilityRole="button"
          disabled={saving}
          onPress={handleSave}
          style={({ pressed }) => ({
            flex: 1,
            minHeight: 48,
            borderRadius: 12,
            backgroundColor: C.steep,
            alignItems: "center",
            justifyContent: "center",
            opacity: saving ? 0.65 : pressed ? 0.78 : 1,
          })}
        >
          <Text style={{ fontFamily: SANS, fontSize: 15.5, fontWeight: "600", color: "#FFFFFF" }}>
            {saving ? "Saving…" : "Save to log"}
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={onClose}
          style={({ pressed }) => ({
            minHeight: 48,
            borderRadius: 12,
            backgroundColor: C.surface,
            borderWidth: 1,
            borderColor: C.line,
            alignItems: "center",
            justifyContent: "center",
            paddingHorizontal: 18,
            opacity: pressed ? 0.75 : 1,
          })}
        >
          <Text style={{ fontFamily: SANS, fontSize: 15, fontWeight: "600", color: C.ink }}>
            Cancel
          </Text>
        </Pressable>
      </View>
    </View>
  );

  return (
    <ExplorerSheet
      visible={visible}
      eyebrow="Off-phone log"
      eyebrowColor={C.steep}
      title="Log a TEA Time"
      subtitle="Every field is optional. Capture whose thoughts, emotions, and actions belong to whom — it still counts."
      onClose={onClose}
      footer={footer}
      maxWidth={540}
    >
      {/* Shared: Date */}
      <Text style={labelStyle}>DATE</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8, marginBottom: 14 }}>
        <Pressable
          accessibilityRole="button"
          onPress={() => setDateStr(todayStr)}
          style={{
            minHeight: 40,
            paddingHorizontal: 12,
            borderRadius: 999,
            backgroundColor: dateStr === todayStr ? C.ink : C.surface,
            borderWidth: 1,
            borderColor: dateStr === todayStr ? C.ink : C.line,
            justifyContent: "center",
          }}
        >
          <Text style={{ fontFamily: SANS, fontSize: 13.5, fontWeight: "600", color: dateStr === todayStr ? "#FFFFFF" : C.ink }}>
            Today
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => setDateStr(yestStr)}
          style={{
            minHeight: 40,
            paddingHorizontal: 12,
            borderRadius: 999,
            backgroundColor: dateStr === yestStr ? C.ink : C.surface,
            borderWidth: 1,
            borderColor: dateStr === yestStr ? C.ink : C.line,
            justifyContent: "center",
          }}
        >
          <Text style={{ fontFamily: SANS, fontSize: 13.5, fontWeight: "600", color: dateStr === yestStr ? "#FFFFFF" : C.ink }}>
            Yesterday
          </Text>
        </Pressable>

        {Platform.OS === "web" ? (
          <input
            type="date"
            aria-label="Conversation date"
            value={dateStr}
            onChange={(e) => setDateStr(e.target.value)}
            style={{
              minHeight: 40,
              borderRadius: 10,
              border: `1px solid ${C.line}`,
              backgroundColor: C.surface,
              color: C.ink,
              fontFamily: "system-ui, -apple-system, sans-serif",
              fontSize: 14,
              padding: "6px 10px",
              boxSizing: "border-box",
            }}
          />
        ) : (
          <TextInput
            value={dateStr}
            onChangeText={setDateStr}
            placeholder="YYYY-MM-DD"
            placeholderTextColor={C.placeholder}
            style={{ ...inputStyle, minWidth: 132, minHeight: 40, paddingVertical: 8 }}
          />
        )}
      </View>
      {friendlyDateLabel(dateStr) ? (
        <Text style={{ fontFamily: SANS, fontSize: 12.5, color: C.soft, marginTop: -8, marginBottom: 14 }}>
          {friendlyDateLabel(dateStr)}
        </Text>
      ) : null}

      {/* Shared: Topic */}
      <Text style={labelStyle}>TOPIC (OPTIONAL)</Text>
      <TextInput
        value={topic}
        onChangeText={setTopic}
        placeholder="e.g. Weeknight bedtime handoff"
        placeholderTextColor={C.placeholder}
        style={{ ...inputStyle, marginBottom: 14 }}
      />

      {/* Shared: Duration */}
      <Text style={labelStyle}>HOW LONG? (OPTIONAL)</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginBottom: 16 }}>
        {DURATION_OPTIONS.map((opt) => {
          const on = minutes === opt.value;
          return (
            <Pressable
              key={opt.value}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              onPress={() => setMinutes(opt.value)}
              style={{
                minHeight: 40,
                paddingHorizontal: 13,
                borderRadius: 999,
                backgroundColor: on ? C.steep : C.surface,
                borderWidth: 1,
                borderColor: on ? C.steep : C.line,
                justifyContent: "center",
              }}
            >
              <Text style={{ fontFamily: SANS, fontSize: 13.5, fontWeight: "600", color: on ? "#FFFFFF" : C.ink }}>
                {opt.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Per-person attribution cards */}
      {renderPersonCard({
        side: "a",
        name: A,
        accent: C.steep,
        headerBg: C.seafoam,
        thoughts: thoughtsA,
        setThoughts: setThoughtsA,
        feelings: feelingsA,
        action: actionA,
        setAction: setActionA,
      })}

      {renderPersonCard({
        side: "b",
        name: B,
        accent: C.T,
        headerBg: C.Tbg,
        thoughts: thoughtsB,
        setThoughts: setThoughtsB,
        feelings: feelingsB,
        action: actionB,
        setAction: setActionB,
      })}

      {/* Shared: Takeaway */}
      <Text style={labelStyle}>QUICK TAKEAWAY (OPTIONAL)</Text>
      <TextInput
        value={note}
        onChangeText={setNote}
        placeholder="One sentence to remember how it felt or what helped…"
        placeholderTextColor={C.placeholder}
        multiline
        style={{ ...inputStyle, minHeight: 68, textAlignVertical: "top", marginBottom: 4 }}
      />
    </ExplorerSheet>
  );
}
