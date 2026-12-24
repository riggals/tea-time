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
  "heard",
  "vulnerable",
  "anxious",
  "frustrated",
  "tired",
].filter((w) => w !== "heard");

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

/**
 * Simple, fast off-phone manual TEA Time entry.
 * Saves as a real shared session (manual: true) so it counts toward stats, Log,
 * Patterns, Open Promises, ShareRecapSheet exports, E2EE sync, and JSON backups.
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
  const [feelings, setFeelings] = useState([]);
  const [actionA, setActionA] = useState("");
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
    setFeelings(Array.isArray(prefill?.feelings) ? [...prefill.feelings] : []);
    setActionA(prefill?.actionA || "");
    setActionB(prefill?.actionB || "");
    setNote(prefill?.note || "");
    setError("");
    setSaving(false);
  }, [visible, prefill]);

  // Merge emotions returned from the Emotion Wheel without wiping other fields
  useEffect(() => {
    if (visible && Array.isArray(externalEmotions)) {
      setFeelings([...externalEmotions]);
      onClearExternalEmotions?.();
    }
  }, [visible, externalEmotions, onClearExternalEmotions]);

  const toggleFeeling = (w) => {
    setFeelings((prev) => (prev.includes(w) ? prev.filter((x) => x !== w) : [...prev, w]));
  };

  const handleSave = async () => {
    if (saving) return;
    setError("");
    const res = buildManualSession(
      { dateStr, topic, minutes, feelings, actionA, actionB, note },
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
    fontSize: 15.5,
    color: C.ink,
  };

  const chipPool = Array.from(new Set([...feelings, ...QUICK_FEELINGS]));

  const footer = (
    <View>
      {error ? (
        <View
          accessibilityLiveRegion="polite"
          style={{
            backgroundColor: C.Ebg,
            borderRadius: 10,
            paddingVertical: 8,
            paddingHorizontal: 12,
            marginBottom: 10,
          }}
        >
          <Text style={{ fontFamily: SANS, fontSize: 13.5, color: C.E }}>{error}</Text>
        </View>
      ) : null}
      <View style={{ flexDirection: "row", gap: 10 }}>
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
            opacity: saving ? 0.5 : pressed ? 0.78 : 1,
          })}
        >
          <Text style={{ fontFamily: SANS, fontSize: 15.5, fontWeight: "700", color: "#FFFFFF" }}>
            {saving ? "Saving…" : "Save to log"}
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={onClose}
          style={({ pressed }) => ({
            minHeight: 48,
            paddingHorizontal: 18,
            borderRadius: 12,
            backgroundColor: C.surface,
            borderWidth: 1,
            borderColor: C.line,
            alignItems: "center",
            justifyContent: "center",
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

  const webDateStyle = {
    width: "100%",
    boxSizing: "border-box",
    minHeight: 44,
    backgroundColor: C.surface,
    border: `1px solid ${C.line}`,
    borderRadius: 12,
    padding: "10px 13px",
    fontFamily: "system-ui, -apple-system, sans-serif",
    fontSize: 16,
    color: C.ink,
    outline: "none",
  };

  return (
    <ExplorerSheet
      visible={visible}
      eyebrow="Off-phone TEA Time"
      eyebrowColor={C.ink}
      title="Quick log"
      subtitle="The best conversations happen face to face. Log the gist in seconds — it still counts."
      onClose={onClose}
      footer={footer}
      maxWidth={520}
    >
      {/* 1. Date */}
      <View style={{ marginBottom: 15 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "baseline" }}>
          <Text style={labelStyle}>DATE</Text>
          {friendlyDateLabel(dateStr) ? (
            <Text style={{ fontFamily: SANS, fontSize: 12.5, color: C.soft, marginBottom: 6 }}>
              {friendlyDateLabel(dateStr)}
            </Text>
          ) : null}
        </View>
        {Platform.OS === "web" ? (
          <input
            type="date"
            aria-label="Conversation date"
            value={dateStr}
            max={localDateInputValue()}
            onChange={(e) => {
              setDateStr(e.target.value);
              setError("");
            }}
            style={webDateStyle}
          />
        ) : (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Previous day"
              onPress={() => setDateStr((d) => shiftLocalDate(d, -1))}
              style={{
                minWidth: 44,
                minHeight: 44,
                borderRadius: 12,
                backgroundColor: C.surface,
                borderWidth: 1,
                borderColor: C.line,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Text style={{ fontSize: 18, color: C.ink }}>‹</Text>
            </Pressable>
            <TextInput
              value={dateStr}
              onChangeText={setDateStr}
              placeholder="YYYY-MM-DD"
              placeholderTextColor={C.placeholder}
              accessibilityLabel="Conversation date (YYYY-MM-DD)"
              style={[inputStyle, { flex: 1, textAlign: "center" }]}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Next day"
              onPress={() => setDateStr((d) => shiftLocalDate(d, 1))}
              style={{
                minWidth: 44,
                minHeight: 44,
                borderRadius: 12,
                backgroundColor: C.surface,
                borderWidth: 1,
                borderColor: C.line,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Text style={{ fontSize: 18, color: C.ink }}>›</Text>
            </Pressable>
          </View>
        )}
      </View>

      {/* 2. Topic (optional) */}
      <View style={{ marginBottom: 15 }}>
        <Text style={labelStyle}>TOPIC OR SHORT NOTE (OPTIONAL)</Text>
        <TextInput
          value={topic}
          onChangeText={setTopic}
          placeholder="Off-phone TEA Time"
          placeholderTextColor={C.placeholder}
          accessibilityLabel="Topic or what you talked about"
          style={inputStyle}
        />
      </View>

      {/* 3. How long? (optional) */}
      <View style={{ marginBottom: 16 }}>
        <Text style={labelStyle}>HOW LONG? (OPTIONAL)</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 7 }}>
          {DURATION_OPTIONS.map((opt) => {
            const on = minutes === opt.value;
            return (
              <Pressable
                key={opt.label}
                accessibilityRole="radio"
                accessibilityState={{ selected: on }}
                onPress={() => setMinutes(opt.value)}
                style={{
                  minHeight: 40,
                  paddingHorizontal: 14,
                  borderRadius: 999,
                  backgroundColor: on ? C.steep : C.surface,
                  borderWidth: 1,
                  borderColor: on ? C.steep : C.line,
                  justifyContent: "center",
                }}
              >
                <Text
                  style={{
                    fontFamily: SANS,
                    fontSize: 13.5,
                    fontWeight: on ? "700" : "500",
                    color: on ? "#FFFFFF" : C.ink,
                  }}
                >
                  {opt.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* 4. Emotions (optional + link to Emotion Wheel) */}
      <View style={{ marginBottom: 16 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
          <Text style={[labelStyle, { marginBottom: 0, color: C.E }]}>EMOTIONS (OPTIONAL)</Text>
          {onOpenWheel ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => onOpenWheel(feelings)}
              style={{ minHeight: 32, justifyContent: "center", paddingHorizontal: 4 }}
            >
              <Text style={{ fontFamily: SANS, fontSize: 13, fontWeight: "700", color: C.E }}>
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
                key={w}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on }}
                onPress={() => toggleFeeling(w)}
                style={{
                  minHeight: 36,
                  paddingHorizontal: 12,
                  borderRadius: 999,
                  backgroundColor: on ? col : C.surface,
                  borderWidth: 1,
                  borderColor: on ? col : C.line,
                  justifyContent: "center",
                }}
              >
                <Text
                  style={{
                    fontFamily: SANS,
                    fontSize: 13.5,
                    fontWeight: on ? "700" : "500",
                    color: on ? "#FFFFFF" : C.ink,
                  }}
                >
                  {w}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* 5. Actions / Promises (optional — saved straight to Open Promises) */}
      <View style={{ marginBottom: 15 }}>
        <Text style={[labelStyle, { color: C.A }]}>ACTIONS / PROMISES (OPTIONAL)</Text>
        <Text style={{ fontFamily: SANS, fontSize: 12.5, color: C.soft, marginBottom: 8 }}>
          Anything you add here shows up under Open Promises on Today so you can check it off.
        </Text>
        <TextInput
          value={actionA}
          onChangeText={setActionA}
          placeholder={`An action for ${A}`}
          placeholderTextColor={C.placeholder}
          accessibilityLabel={`An action for ${A}`}
          multiline
          style={[inputStyle, { marginBottom: 8, minHeight: 46, textAlignVertical: "top", paddingTop: 11, paddingBottom: 11 }]}
        />
        <TextInput
          value={actionB}
          onChangeText={setActionB}
          placeholder={`An action for ${B}`}
          placeholderTextColor={C.placeholder}
          accessibilityLabel={`An action for ${B}`}
          multiline
          style={[inputStyle, { minHeight: 46, textAlignVertical: "top", paddingTop: 11, paddingBottom: 11 }]}
        />
      </View>

      {/* 6. Quick takeaway (optional) */}
      <View style={{ marginBottom: 6 }}>
        <Text style={labelStyle}>QUICK TAKEAWAY (OPTIONAL)</Text>
        <TextInput
          value={note}
          onChangeText={setNote}
          placeholder="One thing you want to remember…"
          placeholderTextColor={C.placeholder}
          accessibilityLabel="Quick takeaway"
          multiline
          numberOfLines={3}
          style={[inputStyle, { minHeight: 80, textAlignVertical: "top", paddingTop: 10 }]}
        />
      </View>
    </ExplorerSheet>
  );
}
