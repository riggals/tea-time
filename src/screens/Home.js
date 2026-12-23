import React, { useState } from "react";
import { View, Text, Pressable, Image } from "react-native";
import { showDialog } from "../dialog";
import { shareText } from "../platform/share";
import { C, MONO, SANS, PHASE } from "../theme";
import { Eyebrow, Display, Body, Btn, Divider } from "../ui";
import { weeksOf, daysSince } from "../storage";
import { promisesText } from "../recap";
import { openVowsFor, keptVowsFor, soloAuthorLabel } from "../domain";
import { glazeById, cupsFinished, towardNextCup, SESSIONS_PER_CUP } from "../cups";
import { kindById, pairLabel } from "../relationships";

function TeaRow({ letter, question, line, last }) {
  const color = PHASE[letter].color;
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "flex-start",
        paddingVertical: 13,
        borderBottomWidth: last ? 0 : 1,
        borderBottomColor: C.line,
      }}
    >
      <Text
        style={{
          fontFamily: SANS,
          fontSize: 27,
          fontWeight: "700",
          color,
          width: 30,
          letterSpacing: -0.5,
          marginTop: -4,
        }}
      >
        {letter}
      </Text>
      <View style={{ flex: 1 }}>
        <Text style={{ fontFamily: SANS, fontSize: 16.5, fontWeight: "600", color: C.steep }}>
          {question}
        </Text>
        <Text style={{ fontFamily: SANS, fontSize: 14.5, lineHeight: 20, color: C.soft, marginTop: 2 }}>
          {line}
        </Text>
      </View>
    </View>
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
          borderLeftWidth: accent ? 3 : 1,
          borderLeftColor: accent || C.line,
          borderRadius: 2,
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

  const shareOpenPromises = () => {
    showDialog(
      "Before you share",
      "Sending promises through Messages, email, or another app copies them off this device into that service's storage.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Continue to share",
          onPress: async () => {
            const res = await shareText({
              message: promisesText(sessions, names),
              title: "TEA Time — Open promises",
            });
            if (res.method === "clipboard") {
              showDialog("Copied to clipboard", "Open promises are copied and ready to paste into a message or note.");
            } else if (!res.ok) {
              showDialog("Couldn't share right now", res.error || "Try again in a moment.");
            }
          },
        },
      ]
    );
  };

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
      {/* ---- who you're with ---- */}
      {pair ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Switch relationship"
          onPress={() => go("people")}
          style={({ pressed }) => ({
            flexDirection: "row",
            alignItems: "center",
            alignSelf: "flex-start",
            minHeight: 44,
            paddingVertical: 8,
            paddingHorizontal: 12,
            marginBottom: 14,
            backgroundColor: C.surface,
            borderWidth: 1,
            borderColor: C.line,
            borderRadius: 2,
            opacity: pressed ? 0.75 : 1,
          })}
        >
          <Text style={{ fontFamily: SANS, fontSize: 14.5, fontWeight: "600", color: C.steep }}>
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

      {/* ---- unfinished draft banner ---- */}
      {draft ? (
        <SectionCard accent={C.T} style={{ marginBottom: 20 }}>
          <Eyebrow color={C.T}>Unfinished draft</Eyebrow>
          <Body size={15.5} color={C.steep} style={{ marginTop: 6 }}>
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

      {/* ---- what this is ---- */}
      <Eyebrow>The practice</Eyebrow>
      <Display size={27} style={{ marginTop: 10 }}>
        One of you speaks. The other listens. Then you swap.
      </Display>
      <Body size={15.5} style={{ marginTop: 10 }}>
        Every turn moves through the same three rooms.
      </Body>

      <View style={{ marginTop: 14 }}>
        <TeaRow
          letter="T"
          question="What are your Thoughts?"
          line="What happened — and what you decided it meant."
        />
        <TeaRow
          letter="E"
          question="What are your Emotions?"
          line="What's underneath that, named out loud."
        />
        <TeaRow
          letter="A"
          question="What Actions do you want to take?"
          line="One action for each other. One action you'll take yourself."
          last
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
          <Body size={15.5} color={C.steep} style={{ marginTop: 8 }}>
            {`It's been ${
              gap < 21 ? "a couple of weeks" : gap < 60 ? "over a month" : "a while"
            }. That happens — busy stretches are normal. Pick something small tonight.`}
          </Body>
        </SectionCard>
      )}

      {/* ---- primary actions ---- */}
      <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", marginTop: 24 }}>
        <View style={{ marginRight: 10, marginBottom: 8 }}>
          <Btn onPress={() => go("session")}>Start a TEA time</Btn>
        </View>
        <View style={{ marginBottom: 8 }}>
          <Btn tone="quiet" onPress={() => go("solo")}>
            On your own
          </Btn>
        </View>
      </View>

      {!names.a && (
        <View style={{ marginTop: 4 }}>
          <Btn tone="ghost" onPress={() => go("people")}>
            Add your names first
          </Btn>
        </View>
      )}

      {/* ---- where you are ---- */}
      <Divider style={{ marginTop: 28 }} />
      <View style={{ flexDirection: "row", paddingVertical: 18 }}>
        {[
          [sessions.length, sessions.length === 1 ? "conversation" : "conversations"],
          [weeks, weeks === 1 ? "week in a row" : "weeks in a row"],
          [openVows.length, "promises open"],
        ].map(([n, l], i) => (
          <View
            key={l}
            style={{
              flex: 1,
              borderLeftWidth: i ? 1 : 0,
              borderLeftColor: C.line,
              paddingLeft: i ? 14 : 0,
            }}
          >
            <Text
              style={{
                fontFamily: SANS,
                fontSize: 30,
                fontWeight: "700",
                letterSpacing: -1.2,
                color: C.steep,
              }}
            >
              {n}
            </Text>
            <Eyebrow style={{ marginTop: 3, fontSize: 10 }}>{l}</Eyebrow>
          </View>
        ))}
      </View>
      <Divider />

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
                  borderRadius: 2,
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
                    borderRadius: 2,
                    marginRight: 12,
                    marginTop: 1,
                  }}
                />
                <Text
                  style={{ flex: 1, fontFamily: SANS, fontSize: 15.5, lineHeight: 22, color: C.steep }}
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
                      borderRadius: 2,
                      marginBottom: 6,
                      opacity: pressed ? 0.7 : 1,
                    })}
                  >
                    <View
                      style={{
                        width: 20,
                        height: 20,
                        backgroundColor: C.A,
                        borderRadius: 2,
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
                    color: C.steep,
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
              <Text style={{ fontFamily: SANS, fontSize: 15.5, fontWeight: "600", color: C.steep }}>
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
            <Eyebrow>
              {new Date(last.date).toLocaleDateString(undefined, {
                month: "short",
                day: "numeric",
              })}
            </Eyebrow>
            <Text
              style={{
                fontFamily: SANS,
                fontSize: 18,
                fontWeight: "600",
                letterSpacing: -0.3,
                color: C.steep,
                marginTop: 6,
              }}
            >
              {last.topic}
            </Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", marginTop: 10 }}>
              {(Array.isArray(last.turns) ? last.turns : [])
                .flatMap((t) => (Array.isArray(t?.feelings) ? t.feelings : []))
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
                      borderRadius: 2,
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
    </View>
  );
}
