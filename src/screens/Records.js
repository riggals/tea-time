import React, { useMemo, useState } from "react";
import { View, Text, Pressable, Image } from "react-native";
import { showDialog } from "../dialog";
import { C, MONO, SANS, PHASE } from "../theme";
import { Eyebrow, Display, Body, Btn, Divider } from "../ui";
import { colorForFeeling } from "../content";
import { recapData } from "../recap";
import ShareRecapSheet from "../components/ShareRecapSheet";
import {
  resolveName,
  resolveVowWho,
  isSoloSession,
  isDeleted,
  sharedSessions,
  soloAuthorLabel,
  sessionFeelings,
} from "../domain";

const shortDate = (ts) =>
  new Date(ts).toLocaleDateString(undefined, { month: "short", day: "numeric" });

export function HistoryScreen({ sessions, open, remove, onOpenManualLog }) {
  const list = sharedSessions(sessions);

  if (!list.length)
    return (
      <View style={{ paddingTop: 52 }}>
        <Eyebrow>Log</Eyebrow>
        <Display size={28} style={{ marginTop: 10 }}>
          Nothing here yet.
        </Display>
        <Body style={{ marginTop: 10 }}>
          Finish one TEA time together and it'll be kept here — the Thoughts, Emotions, and
          Actions each of you shared. Private solo prep notes live separately on Today.
        </Body>
        {onOpenManualLog ? (
          <View style={{ marginTop: 20 }}>
            <Btn onPress={onOpenManualLog}>+ Quick log</Btn>
          </View>
        ) : null}
      </View>
    );

  const confirmDelete = (s) =>
    showDialog("Delete this conversation?", s.topic, [
      { text: "Keep", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: () => remove(s.id) },
    ]);

  return (
    <View style={{ paddingTop: 34 }}>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <Eyebrow>Log</Eyebrow>
        {onOpenManualLog ? (
          <Btn small tone="quiet" onPress={onOpenManualLog} accessibilityLabel="Add quick off-phone log">
            + Quick log
          </Btn>
        ) : null}
      </View>
      <Display style={{ marginTop: 10, marginBottom: 22 }}>
        Everything you've said on purpose.
      </Display>
      {list.map((s) => {
        const vows = (Array.isArray(s.vows) ? s.vows : []).filter((v) => v && !isDeleted(v));
        const kept = vows.filter((v) => v.done).length;
        return (
          <View
            key={s.id}
            style={{
              backgroundColor: C.surface,
              borderWidth: 1,
              borderColor: C.line,
              borderRadius: 14,
              marginBottom: 10,
              paddingHorizontal: 14,
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", paddingVertical: 12 }}>
              <Text
                style={{ fontFamily: MONO, fontSize: 11, color: C.soft, width: 58, paddingTop: 2 }}
              >
                {shortDate(s.date).toUpperCase()}
              </Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => open(s)}
                style={({ pressed }) => ({
                  flex: 1,
                  minHeight: 44,
                  justifyContent: "center",
                  opacity: pressed ? 0.7 : 1,
                })}
              >
                <Text
                  style={{
                    fontFamily: SANS,
                    fontSize: 17.5,
                    fontWeight: "600",
                    letterSpacing: -0.4,
                    color: C.ink,
                  }}
                >
                  {s.topic}
                </Text>
                <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 6, marginTop: 5 }}>
                  {s.manual ? (
                    <Text
                      style={{
                        fontFamily: MONO,
                        fontSize: 9.5,
                        fontWeight: "700",
                        letterSpacing: 0.7,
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
                  <Text style={{ fontFamily: MONO, fontSize: 11, color: C.soft }}>
                    {s.manual
                      ? [
                          s.minutes > 0 ? `${s.minutes} MIN` : null,
                          vows.length > 0 ? `${kept}/${vows.length} KEPT` : null,
                        ]
                          .filter(Boolean)
                          .join(" · ") || "LOGGED"
                      : `${s.minutes || 1} MIN · ${kept}/${vows.length} KEPT`}
                  </Text>
                </View>
              </Pressable>
              <Pressable
                onPress={() => confirmDelete(s)}
                accessibilityRole="button"
                accessibilityLabel={`Delete conversation: ${s.topic}`}
                style={{ minHeight: 44, minWidth: 56, justifyContent: "center", alignItems: "flex-end" }}
              >
                <Text style={{ fontFamily: MONO, fontSize: 11, color: C.soft }}>DELETE</Text>
              </Pressable>
            </View>
          </View>
        );
      })}
    </View>
  );
}

export function DetailScreen({
  s,
  pairNames,
  back,
  cupMoment,
  onSeeShelf,
  toggleVow,
  onBringSolo,
}) {
  const [shareOpen, setShareOpen] = useState(false);
  const shareData = useMemo(() => (s ? recapData(s, pairNames) : null), [s, pairNames]);

  if (!s) return null;
  const solo = isSoloSession(s);
  const turns = Array.isArray(s.turns) ? s.turns : [];
  const vows = solo ? [] : (Array.isArray(s.vows) ? s.vows : []).filter((v) => v && !isDeleted(v));

  const send = () => setShareOpen(true);

  return (
    <View style={{ paddingTop: 28 }}>
      <Btn tone="ghost" small onPress={back}>
        {solo ? "← Back to Today" : "← Back to log"}
      </Btn>

      {cupMoment ? (
        <View
          style={{
            marginTop: 20,
            backgroundColor: C.honey,
            borderWidth: 1,
            borderColor: C.line,
            borderRadius: 18,
            padding: 22,
            alignItems: "center",
          }}
        >
          {cupMoment.glaze ? (
            <Image
              source={cupMoment.glaze.img}
              style={{ width: 108, height: 84, resizeMode: "contain", marginBottom: 14 }}
            />
          ) : null}
          <Eyebrow color={C.ink}>
            {cupMoment.count === 1 ? "First cup finished" : `Cup number ${cupMoment.count}`}
          </Eyebrow>
          <Display size={23} color={C.ink} style={{ marginTop: 10, textAlign: "center" }}>
            That's a full cup of tea between you.
          </Display>
          <Body size={15.5} color={C.soft} style={{ marginTop: 10, textAlign: "center" }}>
            {cupMoment.glaze
              ? `Three conversations, start to finish. ${cupMoment.glaze.name} is open on the shelf if you want it.`
              : "Three conversations, start to finish. You've opened every glaze on the shelf."}
          </Body>
          {onSeeShelf ? (
            <View style={{ marginTop: 18 }}>
              <Btn onPress={onSeeShelf}>
                See the shelf
              </Btn>
            </View>
          ) : null}
        </View>
      ) : null}

      <Eyebrow style={{ marginTop: 20 }}>
        {new Date(s.date).toLocaleDateString(undefined, {
          weekday: "long",
          month: "long",
          day: "numeric",
        })}
      </Eyebrow>
      <Display style={{ marginTop: 8, marginBottom: solo ? 10 : 24 }}>{s.topic}</Display>
      {solo ? (
        <View style={{ marginBottom: 24 }}>
          <Body size={14.5} color={C.T}>
            {`Private solo prep (${soloAuthorLabel(s, pairNames)}) — never synced, never counted in cups or patterns.`}
          </Body>
          {onBringSolo ? (
            <View style={{ marginTop: 12 }}>
              <Btn small color={C.T} onPress={() => onBringSolo(s)}>
                Bring into a session
              </Btn>
            </View>
          ) : null}
        </View>
      ) : null}

      {!solo && s.manual && turns.length > 0 ? (
        <View style={{ flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 18 }}>
          <Text
            style={{
              fontFamily: MONO,
              fontSize: 10,
              fontWeight: "700",
              letterSpacing: 1.1,
              color: C.ink,
              backgroundColor: C.seafoam,
              paddingVertical: 3,
              paddingHorizontal: 8,
              borderRadius: 999,
            }}
          >
            OFF-PHONE LOG
          </Text>
          {s.minutes > 0 ? (
            <Text style={{ fontFamily: MONO, fontSize: 11, color: C.soft }}>
              {`${s.minutes} MIN`}
            </Text>
          ) : null}
        </View>
      ) : null}

      {!solo && s.manual && turns.length === 0 ? (
        <View
          style={{
            backgroundColor: C.surface,
            borderWidth: 1,
            borderColor: C.line,
            borderLeftWidth: 4,
            borderLeftColor: C.steep,
            borderRadius: 14,
            padding: 16,
            marginBottom: 24,
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
            <Text
              style={{
                fontFamily: MONO,
                fontSize: 10,
                fontWeight: "700",
                letterSpacing: 1.1,
                color: C.ink,
                backgroundColor: C.seafoam,
                paddingVertical: 3,
                paddingHorizontal: 8,
                borderRadius: 999,
              }}
            >
              OFF-PHONE LOG
            </Text>
            {s.minutes > 0 ? (
              <Text style={{ fontFamily: MONO, fontSize: 11, color: C.soft }}>
                {`${s.minutes} MIN`}
              </Text>
            ) : null}
          </View>
          {Array.isArray(s.feelings) && s.feelings.length > 0 ? (
            <View style={{ marginBottom: s.note ? 14 : 0 }}>
              <Eyebrow color={C.E}>Emotions</Eyebrow>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 8 }}>
                {s.feelings.map((f, idx) => (
                  <View
                    key={f + idx}
                    style={{
                      backgroundColor: colorForFeeling(f),
                      paddingVertical: 4,
                      paddingHorizontal: 10,
                      borderRadius: 999,
                    }}
                  >
                    <Text style={{ fontFamily: SANS, fontSize: 13.5, fontWeight: "600", color: "#FFFFFF" }}>
                      {f}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          ) : null}
          {s.note ? (
            <View>
              <Eyebrow color={C.soft}>Takeaway</Eyebrow>
              <Body color={C.ink} style={{ marginTop: 6 }}>
                {s.note}
              </Body>
            </View>
          ) : null}
          {!s.note && !(Array.isArray(s.feelings) && s.feelings.length > 0) ? (
            <Body color={C.soft} size={15}>
              Logged off the phone — the focus stayed on the conversation.
            </Body>
          ) : null}
        </View>
      ) : null}

      {turns.map((t, i) => {
        const feelings = Array.isArray(t?.feelings) ? t.feelings : [];
        const rows = [
          ["T", t?.thoughts || ""],
          ["E", feelings.join("  ·  ")],
          [
            "A",
            [t?.ask && `Action: ${t.ask}`, t?.offer && `Offered: ${t.offer}`]
              .filter(Boolean)
              .join("\n"),
          ],
        ];
        const heading = solo
          ? soloAuthorLabel(s, pairNames)
          : resolveName(t?.who, pairNames, s.names);
        return (
          <View key={i} style={{ marginBottom: 28 }}>
            <Text
              style={{
                fontFamily: MONO,
                fontSize: 12,
                letterSpacing: 1.6,
                color: C.ink,
                paddingBottom: 8,
                borderBottomWidth: 1,
                borderBottomColor: C.line,
                marginBottom: 16,
              }}
            >
              {heading.toUpperCase()}
            </Text>

            {rows.map(([k, body]) =>
              body ? (
                <View key={k} style={{ flexDirection: "row", marginBottom: 14 }}>
                  <View
                    style={{
                      width: 22,
                      height: 22,
                      backgroundColor: PHASE[k].color,
                      alignItems: "center",
                      justifyContent: "center",
                      borderRadius: 7,
                      marginRight: 14,
                    }}
                  >
                    <Text style={{ fontFamily: MONO, fontSize: 12, fontWeight: "700", color: "#fff" }}>
                      {k}
                    </Text>
                  </View>
                  <Body color={C.ink} style={{ flex: 1 }}>
                    {body}
                  </Body>
                </View>
              ) : null
            )}

            {t?.mirror ? (
              <View
                style={{
                  backgroundColor: C.seafoam,
                  borderWidth: 1,
                  borderColor: "rgba(11, 120, 116, 0.16)",
                  padding: 16,
                  marginTop: 8,
                  borderRadius: 12,
                }}
              >
                <Eyebrow color={C.ink}>Heard back as</Eyebrow>
                <Body color={C.ink} size={15.5} style={{ marginTop: 8 }}>
                  {t.mirror}
                </Body>
                {t.withYou ? (
                  <>
                    <Eyebrow color={C.ink} style={{ marginTop: 16 }}>
                      On your side
                    </Eyebrow>
                    <Body color={C.soft} size={15.5} style={{ marginTop: 8 }}>
                      {t.withYou}
                    </Body>
                  </>
                ) : null}
              </View>
            ) : null}
          </View>
        );
      })}

      {solo && s.headline ? (
        <View
          style={{
            borderLeftWidth: 3,
            borderLeftColor: C.T,
            paddingLeft: 14,
            marginBottom: 26,
          }}
        >
          <Eyebrow color={C.T}>If they only hear one thing</Eyebrow>
          <Body color={C.ink} style={{ marginTop: 6 }}>
            {s.headline}
          </Body>
        </View>
      ) : null}

      {!solo && s.manual && turns.length > 0 && s.note ? (
        <View
          style={{
            backgroundColor: C.porcelain,
            borderWidth: 1,
            borderColor: C.line,
            borderLeftWidth: 4,
            borderLeftColor: C.steep,
            borderRadius: 12,
            padding: 14,
            marginBottom: 24,
          }}
        >
          <Eyebrow color={C.soft}>Takeaway</Eyebrow>
          <Body color={C.ink} style={{ marginTop: 6 }}>
            {s.note}
          </Body>
        </View>
      ) : null}

            {!solo && vows.length > 0 && (
        <View style={{ borderTopWidth: 1, borderTopColor: C.line, paddingTop: 20, marginBottom: 24 }}>
          <Eyebrow color={C.A}>Promises</Eyebrow>
          <View style={{ marginTop: 10 }}>
            {vows.map((v) => {
              const who = resolveVowWho(v, pairNames, s.names);
              return (
                <Pressable
                  key={v.id}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: !!v.done }}
                  accessibilityLabel={`${v.done ? "Mark open again" : "Mark kept"}: ${who} — ${v.text}`}
                  onPress={() => toggleVow && toggleVow(s.id, v.id)}
                  style={{
                    flexDirection: "row",
                    alignItems: "flex-start",
                    minHeight: 48,
                    padding: 12,
                    backgroundColor: v.done ? C.porcelain : C.surface,
                    borderWidth: 1,
                    borderColor: C.line,
                    borderLeftWidth: 3,
                    borderLeftColor: C.A,
                    borderRadius: 12,
                    marginBottom: 8,
                  }}
                >
                  <View
                    style={{
                      width: 20,
                      height: 20,
                      borderWidth: 1.5,
                      borderColor: C.A,
                      backgroundColor: v.done ? C.A : "transparent",
                      borderRadius: 6,
                      marginRight: 12,
                      marginTop: 1,
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    {v.done ? (
                      <Text style={{ color: "#fff", fontSize: 12, fontWeight: "700" }}>✓</Text>
                    ) : null}
                  </View>
                  <Text
                    style={{
                      flex: 1,
                      fontFamily: SANS,
                      fontSize: 15,
                      lineHeight: 21,
                      color: v.done ? C.soft : C.ink,
                    }}
                  >
                    <Text style={{ fontFamily: MONO, fontSize: 11, color: C.A }}>
                      {who.toUpperCase()} —{" "}
                    </Text>
                    {v.text}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      )}

      {!solo && (
        <View
          style={{
            borderTopWidth: 1,
            borderTopColor: C.line,
            paddingTop: 22,
            marginBottom: 24,
          }}
        >
          <Eyebrow color={C.A}>Both of you should have this</Eyebrow>
          <Body style={{ marginTop: 10, marginBottom: 14 }}>
            Send a designed PDF, an image card, or plain text so they can reread it tomorrow on their own phone. Note that
            sending leaves TEA Time and lives in that messaging or email app.
          </Body>
          <Btn tone="quiet" onPress={send}>
            Send this recap
          </Btn>
        </View>
      )}

      {!solo && (s.close?.thanksA || s.close?.thanksB) && (
        <View style={{ borderTopWidth: 1, borderTopColor: C.line, paddingTop: 20, marginBottom: 24 }}>
          <Eyebrow>Appreciations</Eyebrow>
          {[
            [resolveName("a", pairNames, s.names), s.close?.thanksA, "a"],
            [resolveName("b", pairNames, s.names), s.close?.thanksB, "b"],
          ].map(([n, txt, side]) =>
            txt ? (
              <Body key={side} color={C.ink} style={{ marginTop: 12 }}>
                <Text style={{ fontFamily: MONO, fontSize: 11, color: C.soft }}>
                  {n.toUpperCase()} —{" "}
                </Text>
                {txt}
              </Body>
            ) : null
          )}
        </View>
      )}
      <ShareRecapSheet
        visible={shareOpen}
        kind="session"
        data={shareData}
        onClose={() => setShareOpen(false)}
      />
    </View>
  );
}

export function PatternsScreen({ sessions, pairNames }) {
  const list = useMemo(() => sharedSessions(sessions), [sessions]);

  const counts = useMemo(() => {
    const m = {};
    list.forEach((s) =>
      sessionFeelings(s).forEach((f) => {
        m[f] = (m[f] || 0) + 1;
      })
    );
    return Object.entries(m)
      .sort((x, y) => y[1] - x[1])
      .slice(0, 9);
  }, [list]);

  const repeats = useMemo(() => {
    const m = {};
    list.forEach((s) => {
      const k = (s.topic || "").trim().toLowerCase();
      if (!k) return;
      m[k] = m[k] || { topic: s.topic, n: 0, last: s.date };
      m[k].n += 1;
      m[k].last = Math.max(m[k].last, s.date);
    });
    return Object.values(m)
      .filter((x) => x.n > 1)
      .sort((a, b) => b.n - a.n)
      .slice(0, 3);
  }, [list]);

  const stale = useMemo(
    () =>
      list
        .flatMap((s) =>
          (Array.isArray(s.vows) ? s.vows : [])
            .filter((v) => v && !isDeleted(v) && !v.done)
            .map((v) => ({
              ...v,
              date: s.date,
              displayWho: resolveVowWho(v, pairNames, s.names),
            }))
        )
        .filter((v) => Date.now() - v.date > 21 * 86400000)
        .slice(0, 3),
    [list, pairNames]
  );

  if (list.length < 2)
    return (
      <View style={{ paddingTop: 52 }}>
        <Eyebrow>Patterns</Eyebrow>
        <Display size={28} style={{ marginTop: 10 }}>
          Two conversations and this fills in.
        </Display>
        <Body style={{ marginTop: 10 }}>
          What you'll see: the emotions that keep coming back, and how often promises actually get
          kept.
        </Body>
      </View>
    );

  const kept = list.flatMap((s) =>
    (Array.isArray(s.vows) ? s.vows : []).filter((v) => v && !isDeleted(v))
  );
  const doneCount = kept.filter((v) => v.done).length;
  const rate = kept.length ? Math.round((doneCount / kept.length) * 100) : 0;
  const max = counts.length ? counts[0][1] : 1;

  return (
    <View style={{ paddingTop: 34 }}>
      <Eyebrow>Patterns</Eyebrow>
      <Display style={{ marginTop: 10, marginBottom: 28 }}>
        What keeps coming up between you.
      </Display>

      <Eyebrow color={C.E}>Named most often</Eyebrow>
      <View style={{ marginTop: 14, marginBottom: 34 }}>
        {counts.map(([w, n]) => (
          <View key={w} style={{ flexDirection: "row", alignItems: "center", marginBottom: 9 }}>
            <Text
              style={{
                width: 112,
                textAlign: "right",
                fontFamily: SANS,
                fontSize: 14.5,
                color: C.ink,
                marginRight: 12,
              }}
            >
              {w}
            </Text>
            <View style={{ flex: 1, height: 16, borderRadius: 8, overflow: "hidden", backgroundColor: "rgba(11, 117, 113, 0.08)" }}>
              <View
                style={{
                  width: `${(n / max) * 100}%`,
                  height: "100%",
                  backgroundColor: colorForFeeling(w),
                  opacity: 0.9,
                }}
              />
            </View>
            <Text
              style={{
                fontFamily: MONO,
                fontSize: 11.5,
                color: C.soft,
                width: 24,
                textAlign: "right",
              }}
            >
              {n}
            </Text>
          </View>
        ))}
      </View>

      {(repeats.length > 0 || stale.length > 0) && (
        <View style={{ marginBottom: 34 }}>
          <Eyebrow color={C.E}>Worth another look</Eyebrow>
          <Body size={15} style={{ marginTop: 10, marginBottom: 14 }}>
            Not a warning — just what's been circling. Resentment usually starts as something raised
            more than once, or a promise that keeps not happening.
          </Body>

          {repeats.map((r) => (
            <View
              key={r.topic}
              style={{
                padding: 14,
                backgroundColor: C.surface,
                borderWidth: 1,
                borderColor: C.line,
                borderLeftWidth: 3,
                borderLeftColor: C.E,
                borderRadius: 12,
                marginBottom: 8,
              }}
            >
              <Text style={{ fontFamily: MONO, fontSize: 10.5, color: C.E, letterSpacing: 1 }}>
                {`RAISED ${r.n} TIMES`}
              </Text>
              <Body color={C.ink} size={15.5} style={{ marginTop: 5 }}>
                {r.topic}
              </Body>
            </View>
          ))}

          {stale.map((v) => (
            <View
              key={v.id}
              style={{
                padding: 14,
                backgroundColor: C.surface,
                borderWidth: 1,
                borderColor: C.line,
                borderLeftWidth: 3,
                borderLeftColor: C.A,
                borderRadius: 12,
                marginBottom: 8,
              }}
            >
              <Text style={{ fontFamily: MONO, fontSize: 10.5, color: C.A, letterSpacing: 1 }}>
                STILL OPEN
              </Text>
              <Body color={C.ink} size={15.5} style={{ marginTop: 5 }}>
                {`${v.displayWho} — ${v.text}`}
              </Body>
            </View>
          ))}
        </View>
      )}

      <Divider />
      <View style={{ paddingTop: 22 }}>
        <Eyebrow color={C.A}>Promises kept</Eyebrow>
        <Text
          style={{
            fontFamily: SANS,
            fontSize: 52,
            fontWeight: "700",
            letterSpacing: -2.2,
            color: C.A,
            marginTop: 6,
          }}
        >
          {`${rate}%`}
        </Text>
        <Body style={{ marginTop: 4 }}>
          {`${doneCount} of ${kept.length} follow-throughs so far. `}
          {rate >= 70
            ? "Trust is built here more than anywhere else in the app."
            : "If this number stays low, the promises are probably too big. Shrink them."}
        </Body>
      </View>
    </View>
  );
}
