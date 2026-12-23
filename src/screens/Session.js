import React, { useState, useEffect, useRef } from "react";
import { View, Text, Pressable, AppState } from "react-native";
import { showDialog } from "../dialog";
import { C, MONO, SANS, PHASE } from "../theme";
import { Eyebrow, Display, Body, Btn, Field, SteepRail, FeelingPicker, Divider } from "../ui";
import { topicsFor, SCAFFOLDS } from "../content";
import { uid, fmtClock } from "../storage";
import {
  createTimer,
  startTimer,
  pauseTimer,
  elapsedSeconds,
} from "../domain";

const emptyTurn = (who) => ({
  who,
  thoughts: "",
  feelings: [],
  ask: "",
  offer: "",
  mirror: "",
  withYou: "",
  landed: null,
});

export default function Session({
  A,
  B,
  kind = "partner",
  mode = "duo",
  initialDraft = null,
  onDraftChange,
  onFinish,
  onQuit,
  onDiscardDraft,
}) {
  const TOPICS = topicsFor(kind);
  const solo = (initialDraft?.mode || mode) === "solo";

  const [stage, setStage] = useState(initialDraft?.stage || "topic");
  const [topic, setTopic] = useState(initialDraft?.topic || "");
  const [custom, setCustom] = useState(initialDraft?.custom || "");
  const [turnIdx, setTurnIdx] = useState(initialDraft?.turnIdx || 0);
  const [turns, setTurns] = useState(
    Array.isArray(initialDraft?.turns) && initialDraft.turns.length
      ? initialDraft.turns
      : solo
      ? [emptyTurn("a")]
      : [emptyTurn("a"), emptyTurn("b")]
  );
  const [phase, setPhase] = useState(initialDraft?.phase || "T");
  const [close, setClose] = useState(
    initialDraft?.close || { vowA: "", vowB: "", thanksA: "", thanksB: "" }
  );
  const [soloHeadline, setSoloHeadline] = useState(initialDraft?.soloHeadline || "");
  const [authorSide, setAuthorSide] = useState(
    initialDraft?.authorSide === "a" || initialDraft?.authorSide === "b"
      ? initialDraft.authorSide
      : null
  );
  const fromSoloId = initialDraft?.fromSoloId || null;

  // Full-session timer: starts when leaving topic, runs across speaker swaps AND through close,
  // and pauses cleanly whenever the app goes to background.
  const [timer, setTimer] = useState(() => {
    const baseTimer = initialDraft?.timer || createTimer();
    return initialDraft?.stage && initialDraft.stage !== "topic"
      ? startTimer(baseTimer)
      : baseTimer;
  });
  const [now, setNow] = useState(Date.now());
  const timerRef = useRef(timer);
  timerRef.current = timer;

  useEffect(() => {
    if (stage === "topic") return undefined;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [stage]);

  useEffect(() => {
    const sub = AppState.addEventListener("change", (nextState) => {
      if (nextState === "active") {
        setNow(Date.now());
        if (stage !== "topic") {
          setTimer((prev) => startTimer(prev, Date.now()));
        }
      } else {
        setTimer((prev) => pauseTimer(prev, Date.now()));
      }
    });
    return () => sub.remove();
  }, [stage]);

  const secs = elapsedSeconds(timer, now);

  // Autosave session draft whenever progress changes (after topic picked or any text entered).
  const draftTimer = useRef(null);
  const finishingRef = useRef(false);
  useEffect(() => {
    if (!onDraftChange || finishingRef.current) return undefined;
    const hasContent =
      topic.trim().length > 0 ||
      turns.some((x) => x.thoughts.trim() || x.feelings.length || x.ask.trim() || x.offer.trim()) ||
      soloHeadline.trim().length > 0;
    if (!hasContent) return undefined;
    clearTimeout(draftTimer.current);
    draftTimer.current = setTimeout(() => {
      if (finishingRef.current) return;
      onDraftChange({
        mode: solo ? "solo" : "duo",
        stage,
        topic,
        custom,
        turnIdx,
        turns,
        phase,
        close,
        soloHeadline,
        authorSide,
        fromSoloId,
        timer: pauseTimer(timerRef.current, Date.now()),
      });
    }, 350);
    return () => clearTimeout(draftTimer.current);
  }, [stage, topic, custom, turnIdx, turns, phase, close, soloHeadline, authorSide, solo, fromSoloId, onDraftChange]);

  const safeTurnIdx = Math.min(turnIdx, Math.max(0, turns.length - 1));
  const currentTurn = turns[safeTurnIdx] || emptyTurn("a");
  const speaker = currentTurn.who === "b" ? B : A;
  // Step 1 wording: relationship-appropriate "other person" phrase, or the first
  // speaker's name when one has been entered (App passes "Partner A/B" when blank).
  const otherRolePhrase =
    { partner: "your partner", family: "your family member", friend: "your friend", coparent: "your co-parent" }[
      kind
    ] || "your partner";
  const speakerHasName = !!speaker && !/^Partner [AB]$/.test(String(speaker).trim());
  const stepOneAskWho = speakerHasName ? String(speaker).trim() : otherRolePhrase;
  const listener = currentTurn.who === "b" ? A : B;
  const setT = (patch) =>
    setTurns((ts) => ts.map((x, i) => (i === safeTurnIdx ? { ...x, ...patch } : x)));

  const confirmLeave = () => {
    const hasDraft = topic.trim().length > 0 || stage !== "topic";
    if (!hasDraft) {
      onQuit();
      return;
    }
    showDialog(
      "Leave this conversation?",
      "Your progress is autosaved as a draft so you can resume later, or you can discard it now.",
      [
        { text: "Stay", style: "cancel" },
        {
          text: "Save draft & leave",
          onPress: () => {
            clearTimeout(draftTimer.current);
            if (onDraftChange) {
              onDraftChange({
                mode: solo ? "solo" : "duo",
                stage,
                topic,
                custom,
                turnIdx: safeTurnIdx,
                turns,
                phase,
                close,
                soloHeadline,
                authorSide,
                fromSoloId,
                timer: pauseTimer(timerRef.current, Date.now()),
              });
            }
            onQuit();
          },
        },
        {
          text: "Discard",
          style: "destructive",
          onPress: () => {
            finishingRef.current = true;
            clearTimeout(draftTimer.current);
            if (onDiscardDraft) onDiscardDraft();
            onQuit();
          },
        },
      ]
    );
  };

  /* ---------------- topic ---------------- */
  if (stage === "topic")
    return (
      <View style={{ paddingTop: 28 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          {solo ? <Eyebrow>Step one</Eyebrow> : <View />}
          <Btn small tone="ghost" onPress={confirmLeave}>
            Leave
          </Btn>
        </View>
        <Display style={{ marginTop: 8 }}>
          {solo
            ? "What do you want to bring up?"
            : `Step 1: Ask ${otherRolePhrase} “What are your thoughts?”`}
        </Display>
        <Body style={{ marginTop: 10, marginBottom: 18 }}>
          {solo
            ? "Strictly private on this phone — never synced and never counted in cups or patterns until you choose to bring it into a session."
            : fromSoloId
            ? "Brought in from your solo prep. You can adjust the topic before starting together."
            : `Ask ${stepOneAskWho} to pick one of the topics below to start the conversation.`}
        </Body>

        {solo && (
          <View style={{ marginBottom: 20 }}>
            <Eyebrow>Who is writing this?</Eyebrow>
            <View style={{ flexDirection: "row", flexWrap: "wrap", marginTop: 8 }}>
              {[
                [null, "Keep private"],
                ["a", A],
                ["b", B],
              ].map(([val, label]) => {
                const on = authorSide === val;
                return (
                  <Pressable
                    key={String(val)}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: on }}
                    onPress={() => setAuthorSide(val)}
                    style={{
                      minHeight: 44,
                      justifyContent: "center",
                      paddingVertical: 8,
                      paddingHorizontal: 14,
                      marginRight: 8,
                      marginBottom: 8,
                      backgroundColor: on ? C.steep : C.surface,
                      borderWidth: 1,
                      borderColor: on ? C.steep : C.line,
                      borderRadius: 12,
                    }}
                  >
                    <Text
                      style={{
                        fontFamily: SANS,
                        fontSize: 14,
                        fontWeight: on ? "600" : "400",
                        color: on ? "#fff" : C.ink,
                      }}
                    >
                      {label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        )}

        <Field
          value={custom}
          onChangeText={(v) => {
            setCustom(v);
            setTopic(v);
          }}
          rows={2}
          placeholder="Write your own…"
        />

        <View style={{ marginTop: 26 }}>
          {TOPICS.map((g, gi) => (
            <View key={g.cat + gi} style={{ marginBottom: 22 }}>
              <View style={{ flexDirection: "row", alignItems: "center" }}>
                <Eyebrow>{g.cat}</Eyebrow>
                {g.tier === "starter" && (
                  <Text
                    style={{
                      fontFamily: MONO,
                      fontSize: 10,
                      letterSpacing: 1,
                      color: C.A,
                      marginLeft: 10,
                    }}
                  >
                    STARTER
                  </Text>
                )}
              </View>
              <View style={{ marginTop: 8 }}>
                {g.items.map((it) => {
                  const on = topic === it;
                  return (
                    <Pressable
                      key={it}
                      accessibilityRole="radio"
                      accessibilityState={{ selected: on }}
                      onPress={() => {
                        setTopic(it);
                        setCustom("");
                      }}
                      style={({ pressed }) => ({
                        minHeight: 46,
                        justifyContent: "center",
                        paddingVertical: 12,
                        paddingHorizontal: 14,
                        marginBottom: 6,
                        backgroundColor: on ? C.steep : C.surface,
                        borderWidth: 1,
                        borderColor: on ? C.steep : C.line,
                        borderRadius: 12,
                        opacity: pressed ? 0.8 : 1,
                      })}
                    >
                      <Text
                        style={{
                          fontFamily: SANS,
                          fontSize: 15.5,
                          color: on ? "#fff" : C.ink,
                        }}
                      >
                        {it}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ))}
        </View>

        <Divider style={{ marginBottom: 16 }} />
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <Btn
            onPress={() => {
              const ts = Date.now();
              setTimer((prev) => startTimer(prev, ts));
              setNow(ts);
              setStage("turn");
            }}
            disabled={!topic.trim()}
          >
            {solo ? "Start" : `${speaker} speaks first`}
          </Btn>
          <View style={{ marginLeft: 8 }}>
            <Btn tone="ghost" onPress={confirmLeave}>
              Not now
            </Btn>
          </View>
        </View>
      </View>
    );

  /* ---------------- the listening screen ---------------- */
  if (stage === "turn" && phase === "mirror")
    return (
      <View style={{ paddingTop: 20 }}>
      <View
        style={{
          backgroundColor: C.seafoam,
          borderWidth: 1,
          borderColor: "rgba(11, 120, 116, 0.18)",
          borderRadius: 18,
          paddingHorizontal: 18,
          paddingTop: 22,
          paddingBottom: 26,
        }}
      >
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <Eyebrow color={C.ink}>{`Listener's turn · ${listener}`}</Eyebrow>
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            <Text style={{ fontFamily: MONO, fontSize: 12.5, color: C.ink, marginRight: 10 }}>
              {fmtClock(secs)}
            </Text>
            <Btn small tone="quiet" onPress={confirmLeave}>
              Leave
            </Btn>
          </View>
        </View>
        <Display color={C.ink} style={{ marginTop: 14 }}>
          Say it back before you say anything of your own.
        </Display>
        <Body color={C.soft} style={{ marginTop: 12, marginBottom: 22 }}>
          {`No rebuttal, no clarifying your side, no "but". Just what you heard ${speaker} say — the thought, the emotion, the action.`}
        </Body>

        <Field
          value={currentTurn.mirror}
          onChangeText={(v) => setT({ mirror: v })}
          placeholder="What I heard you say is…"
          rows={5}
        />

        <View style={{ height: 20 }} />
        <Eyebrow color={C.ink}>Then tell them you're on their side</Eyebrow>
        <Body size={14.5} color={C.soft} style={{ marginTop: 8, marginBottom: 10 }}>
          Not agreement — you can still disagree. Just say why it makes sense that they'd feel this
          way, and what you'll back them on.
        </Body>
        <Field
          value={currentTurn.withYou || ""}
          onChangeText={(v) => setT({ withYou: v })}
          placeholder="That makes sense to me because… and I'm with you on…"
          rows={4}
        />

        <View
          style={{
            marginTop: 26,
            paddingTop: 22,
            borderTopWidth: 1,
            borderTopColor: "rgba(11, 120, 116, 0.18)",
          }}
        >
          <Eyebrow color={C.ink}>{`${speaker} — did that land?`}</Eyebrow>
          <View style={{ flexDirection: "row", flexWrap: "wrap", marginTop: 14 }}>
            <View style={{ marginRight: 8, marginBottom: 8 }}>
              <Btn
                tone="solid"
                onPress={() => {
                  setT({ landed: true });
                  if (safeTurnIdx === 0 && turns.length > 1) {
                    setTurnIdx(1);
                    setPhase("T");
                    // Timer intentionally keeps running across speaker swap!
                  } else {
                    setStage("close");
                  }
                }}
              >
                Yes — that's it
              </Btn>
            </View>
            <Btn tone="quiet" onPress={() => setPhase("T")}>
              Not quite — let me try again
            </Btn>
          </View>
        </View>
      </View>
      </View>
    );

  /* ---------------- T / E / A ---------------- */
  if (stage === "turn") {
    const p = PHASE[phase];
    const next = phase === "T" ? "E" : phase === "E" ? "A" : solo ? "done" : "mirror";
    const canGo =
      phase === "T"
        ? currentTurn.thoughts.trim().length > 2
        : phase === "E"
        ? currentTurn.feelings.length > 0
        : currentTurn.ask.trim().length > 2 || currentTurn.offer.trim().length > 2;

    return (
      <View style={{ paddingTop: 24 }}>
        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "flex-start",
            marginBottom: 18,
          }}
        >
          <View style={{ flex: 1, paddingRight: 10 }}>
            <Eyebrow color={p.color}>
              {solo ? "Working it out on your own" : `${speaker} speaking · ${listener} listening`}
            </Eyebrow>
            <Body size={13.5} style={{ marginTop: 5 }}>
              {topic}
            </Body>
          </View>
          <View style={{ alignItems: "flex-end" }}>
            <Text style={{ fontFamily: MONO, fontSize: 13, color: C.soft }}>{fmtClock(secs)}</Text>
            <Btn small tone="ghost" onPress={confirmLeave} accessibilityLabel="Leave conversation">
              Leave
            </Btn>
          </View>
        </View>

        <View style={{ flexDirection: "row" }}>
          <SteepRail phase={phase} progress={secs / 180} />
          <View style={{ flex: 1, marginLeft: 18 }}>
            <Display color={p.color} style={{ marginBottom: 8 }}>
              {p.word}
            </Display>

            {phase === "T" && (
              <>
                <Body size={15.5} style={{ marginBottom: 16 }}>
                  Separate what happened from what you decided it meant. Both are allowed here — just
                  label which is which.
                </Body>
                <Field
                  value={currentTurn.thoughts}
                  onChangeText={(v) => setT({ thoughts: v })}
                  placeholder="Say it plainly…"
                  rows={7}
                />
              </>
            )}

            {phase === "E" && (
              <>
                <Body size={15.5} style={{ marginBottom: 16 }}>
                  Name up to four. Anger is usually a lid — check what's under it before you move on.
                </Body>
                <FeelingPicker
                  selected={currentTurn.feelings}
                  onToggle={(w) =>
                    setT({
                      feelings: currentTurn.feelings.includes(w)
                        ? currentTurn.feelings.filter((x) => x !== w)
                        : currentTurn.feelings.length < 4
                        ? [...currentTurn.feelings, w]
                        : currentTurn.feelings,
                    })
                  }
                />
              </>
            )}

            {phase === "A" && (
              <>
                <Body size={15.5} style={{ marginBottom: 16 }}>
                  Requests beat complaints. Make it small enough to happen this week and specific
                  enough to notice.
                </Body>
                <Eyebrow color={C.A}>An action I'm asking of you</Eyebrow>
                <View style={{ height: 8 }} />
                <Field
                  value={currentTurn.ask}
                  onChangeText={(v) => setT({ ask: v })}
                  rows={3}
                  placeholder="Would you be willing to…"
                />
                <View style={{ height: 18 }} />
                <Eyebrow color={C.A}>What I'll do myself</Eyebrow>
                <View style={{ height: 8 }} />
                <Field
                  value={currentTurn.offer}
                  onChangeText={(v) => setT({ offer: v })}
                  rows={3}
                  placeholder="I'll…"
                />
              </>
            )}

            {SCAFFOLDS[phase] && (
              <View style={{ marginTop: 16, paddingTop: 14, borderTopWidth: 1, borderTopColor: C.line }}>
                <Eyebrow>If you're stuck</Eyebrow>
                {SCAFFOLDS[phase].map((s) => (
                  <Body key={s} size={14.5} style={{ marginTop: 7 }}>
                    {s}
                  </Body>
                ))}
              </View>
            )}

            <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", marginTop: 24 }}>
              <View style={{ marginRight: 6, marginBottom: 8 }}>
                <Btn
                  color={p.color}
                  onPress={() => (next === "done" ? setStage("close") : setPhase(next))}
                  disabled={!canGo}
                >
                  {next === "done"
                    ? "Finish"
                    : next === "mirror"
                    ? `Hand it to ${listener}`
                    : `Move to ${PHASE[next].label}`}
                </Btn>
              </View>
              {phase !== "T" && (
                <View style={{ marginBottom: 8 }}>
                  <Btn tone="ghost" onPress={() => setPhase(phase === "A" ? "E" : "T")}>
                    Back
                  </Btn>
                </View>
              )}
            </View>
          </View>
        </View>
      </View>
    );
  }

  /* ---------------- close ---------------- */
  if (solo)
    return (
      <View style={{ paddingTop: 28 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <Eyebrow>Ready · {fmtClock(secs)}</Eyebrow>
          <Btn small tone="ghost" onPress={confirmLeave}>
            Leave
          </Btn>
        </View>
        <Display style={{ marginTop: 10 }}>You've got it straight now.</Display>
        <Body style={{ marginTop: 10, marginBottom: 24 }}>
          Saved strictly on this phone under your private solo prep. When you're ready, tap "Bring
          into a session" on Today to load it into a conversation.
        </Body>

        <View style={{ borderLeftWidth: 3, borderLeftColor: C.T, paddingLeft: 16, marginBottom: 24 }}>
          <Eyebrow color={C.T}>If they only hear one thing</Eyebrow>
          <View style={{ height: 10 }} />
          <Field
            value={soloHeadline}
            onChangeText={setSoloHeadline}
            rows={3}
            placeholder="The one sentence I most want them to understand…"
          />
        </View>

        <Btn
          full
          onPress={() => {
            finishingRef.current = true;
            clearTimeout(draftTimer.current);
            const finalSecs = elapsedSeconds(pauseTimer(timerRef.current, Date.now()), Date.now());
            const ts = Date.now();
            onFinish({
              id: uid(),
              date: ts,
              updatedAt: ts,
              deletedAt: null,
              topic,
              mode: "solo",
              isSolo: true,
              authorSide,
              names: { a: A, b: B },
              turns,
              close: { vowA: "", vowB: "", thanksA: "", thanksB: "" },
              vows: [],
              headline: soloHeadline.trim(),
              minutes: Math.max(1, Math.round(finalSecs / 60)),
            });
          }}
        >
          Save private prep
        </Btn>
        <View style={{ height: 10 }} />
        <Btn tone="ghost" full onPress={confirmLeave}>
          Leave or discard
        </Btn>
      </View>
    );

  return (
    <View style={{ paddingTop: 28 }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <Eyebrow>Last step · {fmtClock(secs)}</Eyebrow>
        <Btn small tone="ghost" onPress={confirmLeave}>
          Leave
        </Btn>
      </View>
      <Display style={{ marginTop: 10 }}>Close the loop.</Display>
      <Body style={{ marginTop: 10, marginBottom: 24 }}>
        One promise each, and one thing you noticed and liked. The promise is what turns a
        conversation into a change.
      </Body>

      {[
        [A, "vowA", "thanksA"],
        [B, "vowB", "thanksB"],
      ].map(([nm, vk, tk]) => (
        <View
          key={vk}
          style={{ marginBottom: 24, borderLeftWidth: 3, borderLeftColor: C.A, paddingLeft: 16 }}
        >
          <Eyebrow color={C.A}>{nm}</Eyebrow>
          <View style={{ height: 10 }} />
          <Field
            value={close[vk]}
            onChangeText={(v) => setClose({ ...close, [vk]: v })}
            rows={2}
            placeholder="Before our next TEA time, I'll…"
          />
          <View style={{ height: 10 }} />
          <Field
            value={close[tk]}
            onChangeText={(v) => setClose({ ...close, [tk]: v })}
            rows={2}
            placeholder="Something I appreciated in you just now…"
          />
        </View>
      ))}

      <Btn
        full
        onPress={() => {
          finishingRef.current = true;
          clearTimeout(draftTimer.current);
          const finalSecs = elapsedSeconds(pauseTimer(timerRef.current, Date.now()), Date.now());
          const ts = Date.now();
          const vows = [];
          // Store speaker reference by side ('a'|'b') — resolved dynamically against current names.
          if (close.vowA.trim())
            vows.push({
              id: uid(),
              whoSide: "a",
              text: close.vowA.trim(),
              done: false,
              updatedAt: ts,
              deletedAt: null,
            });
          if (close.vowB.trim())
            vows.push({
              id: uid(),
              whoSide: "b",
              text: close.vowB.trim(),
              done: false,
              updatedAt: ts,
              deletedAt: null,
            });
          onFinish({
            id: uid(),
            date: ts,
            updatedAt: ts,
            deletedAt: null,
            topic,
            mode: "duo",
            isSolo: false,
            authorSide: null,
            names: { a: A, b: B },
            turns,
            close,
            vows,
            headline: "",
            fromSoloId,
            minutes: Math.max(1, Math.round(finalSecs / 60)),
          });
        }}
      >
        Save this conversation
      </Btn>
      <View style={{ height: 10 }} />
      <Btn tone="ghost" full onPress={confirmLeave}>
        Leave or discard
      </Btn>
    </View>
  );
}
