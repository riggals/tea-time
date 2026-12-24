import React, { useState } from "react";
import { View, Text, Pressable, Image } from "react-native";
import { showDialog } from "../dialog";
import { C, MONO, SANS, PHASE } from "../theme";
import { Eyebrow, Display, Body, Btn, Divider } from "../ui";
import { weeksOf, daysSince } from "../storage";
import { promisesData } from "../recap";
import ShareRecapSheet from "../components/ShareRecapSheet";
import { openVowsFor, keptVowsFor, soloAuthorLabel, sessionFeelings } from "../domain";
import { glazeById, cupsFinished, towardNextCup, SESSIONS_PER_CUP } from "../cups";
import { kindById, pairLabel } from "../relationships";

const TEA_TINT = {
  T: { bg: C.Tbg, border: "rgba(20, 114, 160, 0.20)" },
  E: { bg: C.Ebg, border: "rgba(194, 59, 93, 0.20)" },
  A: { bg: C.Abg, border: "rgba(31, 126, 79, 0.20)" },
};

function TeaRow({ letter, question, line, hint, accessibilityLabel, onPress }) {
  const color = PHASE[letter].color;
  const tint = TEA_TINT[letter];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || question}
      onPress={onPress}
      style={({ pressed, hovered }) => ({
        flexDirection: "row",
        alignItems: "center",
        minHeight: 68,
        paddingVertical: 12,
        paddingHorizontal: 14,
        marginBottom: 10,
        backgroundColor: tint.bg,
        borderWidth: 1,
        borderColor: hovered || pressed ? color : tint.border,
        borderRadius: 14,
        opacity: pressed ? 0.78 : 1,
        transform: pressed ? [{ scale: 0.99 }] : undefined,
      })}
    >
      <View
        style={{
          width: 38,
          height: 38,
          borderRadius: 11,
          backgroundColor: color,
          alignItems: "center",
          justifyContent: "center",
          marginRight: 13,
          flexShrink: 0,
        }}
      >
        <Text style={{ fontFamily: SANS, fontSize: 19, fontWeight: "700", color: "#FFFFFF" }}>
          {letter}
        </Text>
      </View>
      <View style={{ flex: 1, paddingRight: 8 }}>
        <Text style={{ fontFamily: SANS, fontSize: 16, fontWeight: "700", color }}>
          {question}
        </Text>
        <Text style={{ fontFamily: SANS, fontSize: 14, lineHeight: 19.5, color: C.soft, marginTop: 2 }}>
          {line}
        </Text>
      </View>
      {hint ? (
        <View style={{ flexShrink: 0, alignItems: "flex-end", justifyContent: "center" }}>
          <Text
            style={{
              fontFamily: MONO,
              fontSize: 10.5,
              fontWeight: "700",
              letterSpacing: 0.5,
              color,
            }}
          >
            {hint} ›
          </Text>
        </View>
      ) : null}
    </Pressable>
  );
}

function SectionCard({ children, accent, onPress, style }) {
  const inner = (
    <View
      style={[
        {
          padding: 16,
          backgroundColor: C.surface,
          borderWidth: 1,
          borderColor: C.line,
          borderLeftWidth: accent ? 4 : 1,
          borderLeftColor: accent || C.line,
          borderRadius: 14,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
  if (!onPress) return inner;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => ({ opacity: pressed ? 0.75 : 1 })}>
      {inner}
    </Pressable>
  );
}

export default function Home({
  pair,
  pairs,
  sessions,
  soloNotes = [],
  draft,
  go,
  openDetail,
  toggleVow,
  onResumeDraft,
  onDiscardDraft,
  onBringSolo,
  onDeleteSolo,
  onOpenTopics,
  onOpenWheel,
  onOpenActions,
  onOpenManualLog,
}) {
  const [showKept, setShowKept] = useState(false);
  const names = pair?.names || { a: "", b: "" };
  const cups = pair?.cups || { a: "celadon", b: "sage" };
  const weeks = weeksOf(sessions);
  const last = sessions[0];
  const gap = last ? daysSince(last.date) : null;
  // ALL open promises across ALL shared sessions (matches Patterns).
  const openVows = openVowsFor(sessions, names);
  const keptVows = keptVowsFor(sessions, names);
  const finished = cupsFinished(sessions.length);
  const { done, left } = towardNextCup(sessions.length);

  const [shareSheetOpen, setShareSheetOpen] = useState(false);
  const shareOpenPromises = () => setShareSheetOpen(true);

  const confirmDiscardDraft = () =>
    showDialog("Discard unfinished draft?", "This removes your autosaved session draft.", [
      { text: "Keep draft", style: "cancel" },
      { text: "Discard", style: "destructive", onPress: onDiscardDraft },
    ]);

  const confirmDeleteSolo = (note) =>
    showDialog("Delete private prep note?", note.topic || "This note is only on this phone.", [
      { text: "Keep", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: () => onDeleteSolo(note.id) },
    ]);

  return (
    <View style={{ paddingTop: 26 }}>
      {/* ---- unfinished draft banner ---- */}
      {draft ? (
        <SectionCard accent={C.T} style={{ marginBottom: 20 }}>
          <Eyebrow color={C.T}>Unfinished draft</Eyebrow>
          <Body size={15.5} color={C.ink} style={{ marginTop: 6 }}>
            {draft.topic
              ? `Pick up where you left off: "${draft.topic}"`
              : "You have an autosaved session draft waiting."}
          </Body>
          <View style={{ flexDirection: "row", flexWrap: "wrap", marginTop: 12 }}>
            <View style={{ marginRight: 8, marginBottom: 4 }}>
              <Btn small color={C.T} onPress={onResumeDraft}>
                Resume
              </Btn>
            </View>
            <Btn small tone="ghost" onPress={confirmDiscardDraft}>
              Discard
            </Btn>
          </View>
        </SectionCard>
      ) : null}

      {/* ---- what this is: sunny hero card ---- */}
      <View
        style={{
          backgroundColor: C.honey,
          borderWidth: 1,
          borderColor: C.line,
          borderRadius: 18,
          paddingHorizontal: 18,
          paddingTop: 16,
          paddingBottom: 18,
        }}
      >
          {pair ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Switch relationship"
              onPress={() => go("people")}
              style={({ pressed }) => ({
                flexDirection: "row",
                flexWrap: "wrap",
                alignItems: "center",
                alignSelf: "flex-start",
                maxWidth: "100%",
                flexShrink: 1,
                minHeight: 44,
                paddingVertical: 8,
                paddingHorizontal: 12,
                marginBottom: 14,
                backgroundColor: C.surface,
                borderWidth: 1,
                borderColor: C.line,
                borderRadius: 999,
                opacity: pressed ? 0.75 : 1,
              })}
            >
              <Text style={{ fontFamily: SANS, fontSize: 14.5, fontWeight: "600", color: C.ink, flexShrink: 1 }}>
                {pairLabel(pair)}
              </Text>
              <Text style={{ fontFamily: MONO, fontSize: 10.5, color: C.soft, marginLeft: 8 }}>
                {kindById(pair.kind).label.toUpperCase()}
              </Text>
              {pairs && pairs.length > 1 ? (
                <Text style={{ fontFamily: MONO, fontSize: 10.5, color: C.T, marginLeft: 10 }}>
                  SWITCH
                </Text>
              ) : null}
            </Pressable>
          ) : null}

        <Eyebrow color={C.ink}>The practice</Eyebrow>
        <Display size={27} style={{ marginTop: 10 }}>
          One of you speaks. The other listens. Then you swap.
        </Display>
        <Body size={15.5} style={{ marginTop: 10 }}>
          Every turn moves through the same three rooms.
        </Body>
      </View>

      <View style={{ marginTop: 14 }}>
        <TeaRow
          letter="T"
          question="What are your Thoughts?"
          line="What happened — and what you decided it meant."
          hint="TOPICS"
          accessibilityLabel="Explore Thoughts topics"
          onPress={onOpenTopics}
        />
        <TeaRow
          letter="E"
          question="What are your Emotions?"
          line="What's underneath that, named out loud."
          hint="WHEEL"
          accessibilityLabel="Open interactive Emotion Wheel"
          onPress={onOpenWheel}
        />
        <TeaRow
          letter="A"
          question="What Actions do you want to take?"
          line="One action for each other. One action you'll take yourself."
          hint="IDEAS"
          accessibilityLabel="Explore Actions ideas"
          onPress={onOpenActions}
        />
      </View>

      <Body size={14.5} style={{ marginTop: 12 }}>
        Fifteen minutes, most nights. While the other speaks, you don't defend, correct, or fix —
        you listen, then say it back.
      </Body>

      {/* ---- re-entry, if they've been away ---- */}
      {gap !== null && gap >= 10 && (
        <SectionCard accent={C.E} style={{ marginTop: 22 }}>
          <Eyebrow color={C.E}>Welcome back</Eyebrow>
          <Body size={15.5} color={C.ink} style={{ marginTop: 8 }}>
            {`It's been ${
              gap < 21 ? "a couple of weeks" : gap < 60 ? "over a month" : "a while"
            }. That happens — busy stretches are normal. Pick something small tonight.`}
          </Body>
        </SectionCard>
      )}

      {/* ---- primary actions ---- */}
      <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", marginTop: 14 }}>
        <View style={{ marginRight: 10, marginBottom: 8 }}>
          <Btn onPress={() => go("session")}>Start TEA Time</Btn>
        </View>
        <View style={{ marginBottom: 8 }}>
          <Btn tone="quiet" onPress={() => go("solo")}>
            On your own
          </Btn>
        </View>
      </View>
      {onOpenManualLog ? (
        <View style={{ marginTop: -2, marginBottom: 2 }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Log an off-phone TEA Time"
            onPress={onOpenManualLog}
            style={({ pressed }) => ({
              alignSelf: "flex-start",
              minHeight: 40,
              justifyContent: "center",
              paddingVertical: 6,
              paddingHorizontal: 2,
              opacity: pressed ? 0.65 : 1,
            })}
          >
            <Text style={{ fontFamily: SANS, fontSize: 14.5, fontWeight: "600", color: C.ink }}>
              Log an off-phone TEA Time →
            </Text>
          </Pressable>
        </View>
      ) : null}

      {!names.a && (
        <View style={{ marginTop: 4 }}>
          <Btn tone="ghost" onPress={() => go("people")}>
            Add your names first
          </Btn>
        </View>
      )}

      {/* ---- where you are: three white stat cards ---- */}
      <View style={{ flexDirection: "row", marginTop: 18 }}>
        {[
          [sessions.length, sessions.length === 1 ? "conversation" : "conversations", C.T],
          [weeks, weeks === 1 ? "week in a row" : "weeks in a row", C.E],
          [openVows.length, openVows.length === 1 ? "open promise" : "open promises", C.A],
        ].map(([n, l, col], i) => (
          <View
            key={l}
            style={{
              flex: 1,
              marginLeft: i ? 10 : 0,
              paddingVertical: 14,
              paddingHorizontal: 8,
              alignItems: "center",
              backgroundColor: C.surface,
              borderWidth: 1,
              borderColor: C.line,
              borderRadius: 12,
            }}
          >
            <Text
              style={{
                fontFamily: SANS,
                fontSize: 30,
                fontWeight: "700",
                letterSpacing: -1.2,
                color: col,
              }}
            >
              {n}
            </Text>
            <Eyebrow style={{ marginTop: 3, fontSize: 10, textAlign: "center" }}>{l}</Eyebrow>
          </View>
        ))}
      </View>

      {/* ---- open & kept promises ---- */}
      {(openVows.length > 0 || keptVows.length > 0) && (
        <View style={{ marginTop: 30 }}>
          <View
            style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}
          >
            <Eyebrow color={C.A}>
              {openVows.length > 0 ? `Promises still open (${openVows.length})` : "Promises"}
            </Eyebrow>
            {openVows.length > 0 ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Send the open promises"
                onPress={shareOpenPromises}
                style={{ minHeight: 44, justifyContent: "center", paddingHorizontal: 8 }}
              >
                <Text style={{ fontFamily: MONO, fontSize: 11, letterSpacing: 1, color: C.soft }}>
                  SEND
                </Text>
              </Pressable>
            ) : null}
          </View>

          <View style={{ marginTop: 6 }}>
            {openVows.map((v) => (
              <Pressable
                key={v.id}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: false }}
                accessibilityLabel={`Mark kept: ${v.displayWho} — ${v.text}`}
                onPress={() => toggleVow(v.sid, v.id)}
                style={({ pressed }) => ({
                  flexDirection: "row",
                  alignItems: "flex-start",
                  minHeight: 48,
                  padding: 14,
                  backgroundColor: C.surface,
                  borderWidth: 1,
                  borderColor: C.line,
                  borderLeftWidth: 3,
                  borderLeftColor: C.A,
                  borderRadius: 12,
                  marginBottom: 8,
                  opacity: pressed ? 0.7 : 1,
                })}
              >
                <View
                  style={{
                    width: 20,
                    height: 20,
                    borderWidth: 1.5,
                    borderColor: C.A,
                    borderRadius: 6,
                    marginRight: 12,
                    marginTop: 1,
                  }}
                />
                <Text
                  style={{ flex: 1, fontFamily: SANS, fontSize: 15.5, lineHeight: 22, color: C.ink }}
                >
                  <Text style={{ fontFamily: MONO, fontSize: 11, color: C.A }}>
                    {v.displayWho.toUpperCase()} —{" "}
                  </Text>
                  {v.text}
                </Text>
              </Pressable>
            ))}
          </View>

          {keptVows.length > 0 && (
            <View style={{ marginTop: 6 }}>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded: showKept }}
                onPress={() => setShowKept((v) => !v)}
                style={{ minHeight: 44, justifyContent: "center" }}
              >
                <Text style={{ fontFamily: MONO, fontSize: 11, letterSpacing: 1, color: C.soft }}>
                  {showKept
                    ? `HIDE KEPT (${keptVows.length})`
                    : `SHOW KEPT (${keptVows.length}) · UNDO`}
                </Text>
              </Pressable>
              {showKept &&
                keptVows.slice(0, 12).map((v) => (
                  <Pressable
                    key={v.id}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: true }}
                    accessibilityLabel={`Mark open again: ${v.displayWho} — ${v.text}`}
                    onPress={() => toggleVow(v.sid, v.id)}
                    style={({ pressed }) => ({
                      flexDirection: "row",
                      alignItems: "flex-start",
                      minHeight: 48,
                      padding: 12,
                      backgroundColor: C.porcelain,
                      borderWidth: 1,
                      borderColor: C.line,
                      borderRadius: 12,
                      marginBottom: 6,
                      opacity: pressed ? 0.7 : 1,
                    })}
                  >
                    <View
                      style={{
                        width: 20,
                        height: 20,
                        backgroundColor: C.A,
                        borderRadius: 6,
                        marginRight: 12,
                        marginTop: 1,
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <Text style={{ color: "#fff", fontSize: 12, fontWeight: "700" }}>✓</Text>
                    </View>
                    <Text
                      style={{
                        flex: 1,
                        fontFamily: SANS,
                        fontSize: 14.5,
                        lineHeight: 20,
                        color: C.soft,
                      }}
                    >
                      <Text style={{ fontFamily: MONO, fontSize: 10.5, color: C.soft }}>
                        {v.displayWho.toUpperCase()} —{" "}
                      </Text>
                      {v.text}
                    </Text>
                  </Pressable>
                ))}
            </View>
          )}
        </View>
      )}

      {/* ---- private solo prep notes (never synced, never counted in stats/cups) ---- */}
      {soloNotes.length > 0 && (
        <View style={{ marginTop: 30 }}>
          <Eyebrow color={C.T}>Your solo prep (private)</Eyebrow>
          <Body size={13.5} style={{ marginTop: 4, marginBottom: 10 }}>
            Kept only on this phone — never synced, never counted in cups or patterns. Bring one into
            a conversation whenever you're ready.
          </Body>
          {soloNotes.map((note) => (
            <SectionCard key={note.id} accent={C.T} style={{ marginBottom: 10 }}>
              <Pressable onPress={() => openDetail(note)} accessibilityRole="button">
                <Eyebrow color={C.soft}>
                  {`${soloAuthorLabel(note, names)} · ${new Date(note.date).toLocaleDateString(
                    undefined,
                    { month: "short", day: "numeric" }
                  )}`}
                </Eyebrow>
                <Text
                  style={{
                    fontFamily: SANS,
                    fontSize: 16.5,
                    fontWeight: "600",
                    color: C.ink,
                    marginTop: 4,
                  }}
                >
                  {note.topic || "Untitled prep"}
                </Text>
                {note.headline ? (
                  <Body size={14} style={{ marginTop: 4 }}>
                    {note.headline}
                  </Body>
                ) : null}
              </Pressable>
              <View style={{ flexDirection: "row", flexWrap: "wrap", marginTop: 10 }}>
                <View style={{ marginRight: 8, marginBottom: 4 }}>
                  <Btn small color={C.T} onPress={() => onBringSolo(note)}>
                    Bring into a session
                  </Btn>
                </View>
                <Btn small tone="ghost" onPress={() => confirmDeleteSolo(note)}>
                  Delete
                </Btn>
              </View>
            </SectionCard>
          ))}
        </View>
      )}

      {/* ---- cups ---- */}
      <View style={{ marginTop: 30 }}>
        <Eyebrow>Your cups</Eyebrow>
        <SectionCard onPress={() => go("shelf")} style={{ marginTop: 12 }}>
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            <Image
              source={glazeById(cups.a).img}
              style={{ width: 56, height: 44, resizeMode: "contain" }}
            />
            <Image
              source={glazeById(cups.b).img}
              style={{ width: 56, height: 44, resizeMode: "contain", marginLeft: 4 }}
            />
            <View style={{ flex: 1, marginLeft: 14 }}>
              <Text style={{ fontFamily: SANS, fontSize: 15.5, fontWeight: "600", color: C.ink }}>
                {finished === 0
                  ? "No full cups yet"
                  : finished === 1
                  ? "1 cup finished"
                  : `${finished} cups finished`}
              </Text>
              <View style={{ flexDirection: "row", alignItems: "center", marginTop: 8 }}>
                {Array.from({ length: SESSIONS_PER_CUP }).map((_, i) => (
                  <View
                    key={i}
                    style={{
                      width: 18,
                      height: 5,
                      marginRight: 4,
                      borderRadius: 3,
                      backgroundColor: i < done ? C.A : "rgba(0,0,0,0.08)",
                    }}
                  />
                ))}
                <Text style={{ fontFamily: MONO, fontSize: 10.5, color: C.soft, marginLeft: 6 }}>
                  {`${left} TO GO`}
                </Text>
              </View>
            </View>
          </View>
        </SectionCard>
      </View>

      {/* ---- last session ---- */}
      {last && (
        <View style={{ marginTop: 30 }}>
          <Eyebrow>Last time</Eyebrow>
          <SectionCard onPress={() => openDetail(last)} style={{ marginTop: 12 }}>
            <View style={{ flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
              <Eyebrow>
                {new Date(last.date).toLocaleDateString(undefined, {
                  month: "short",
                  day: "numeric",
                })}
              </Eyebrow>
              {last.manual ? (
                <Text
                  style={{
                    fontFamily: MONO,
                    fontSize: 9.5,
                    fontWeight: "700",
                    letterSpacing: 0.8,
                    color: C.ink,
                    backgroundColor: C.seafoam,
                    paddingVertical: 2,
                    paddingHorizontal: 7,
                    borderRadius: 999,
                  }}
                >
                  OFF-PHONE
                </Text>
              ) : null}
            </View>
            <Text
              style={{
                fontFamily: SANS,
                fontSize: 18,
                fontWeight: "600",
                letterSpacing: -0.3,
                color: C.ink,
                marginTop: 6,
              }}
            >
              {last.topic}
            </Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", marginTop: 10 }}>
              {sessionFeelings(last)
                .slice(0, 6)
                .map((f, i) => (
                  <Text
                    key={i}
                    style={{
                      fontFamily: MONO,
                      fontSize: 11,
                      color: C.soft,
                      backgroundColor: C.porcelain,
                      paddingVertical: 3,
                      paddingHorizontal: 8,
                      marginRight: 6,
                      marginBottom: 6,
                      borderRadius: 999,
                    }}
                  >
                    {f}
                  </Text>
                ))}
            </View>
          </SectionCard>
        </View>
      )}

      {/* ---- why ---- */}
      <View style={{ marginTop: 28, marginBottom: 8 }}>
        <Btn tone="ghost" onPress={() => go("why")}>
          Why this exists →
        </Btn>
      </View>
      <ShareRecapSheet
        visible={shareSheetOpen}
        kind="promises"
        data={shareSheetOpen ? promisesData(sessions, names) : null}
        onClose={() => setShareSheetOpen(false)}
      />
    </View>
  );
}
