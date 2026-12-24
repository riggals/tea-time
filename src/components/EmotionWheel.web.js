import React, { useMemo, useState } from "react";
import { View, Text, Pressable } from "react-native";
import { C, MONO, SANS } from "../theme";
import { emotionWheelData, lookupEmotion } from "../content";

// Overview circle geometry (exact 3-ring ISU proportions: 6 core · 36 middle · 72 outer)
const O_CX = 240;
const O_CY = 240;
const O_HUB = 32;
const O_CORE_IN = 35;
const O_CORE_OUT = 104;
const O_MID_IN = 107;
const O_MID_OUT = 194;
const O_OUT_IN = 197;
const O_OUT_OUT = 230;

// Focused 3-ring radial fan geometry (single core family magnified to 220° arc)
const F_CX = 250;
const F_CY = 270;
const F_HUB = 34;
const F_CORE_IN = 37;
const F_CORE_OUT = 90;
const F_MID_IN = 93;
const F_MID_OUT = 166;
const F_OUT_IN = 169;
const F_OUT_OUT = 244;
const FAN_START = -200; // arching cleanly left -> top -> right
const FAN_END = 20;

function polar(cx, cy, r, deg) {
  const rad = (deg * Math.PI) / 180;
  return [cx + r * Math.cos(rad), cy + r * Math.sin(rad)];
}

function donutSectorPath(cx, cy, rIn, rOut, startDeg, endDeg) {
  const large = endDeg - startDeg > 180 ? 1 : 0;
  const [x1, y1] = polar(cx, cy, rOut, startDeg);
  const [x2, y2] = polar(cx, cy, rOut, endDeg);
  const [x3, y3] = polar(cx, cy, rIn, endDeg);
  const [x4, y4] = polar(cx, cy, rIn, startDeg);
  return [
    `M ${x1.toFixed(2)} ${y1.toFixed(2)}`,
    `A ${rOut} ${rOut} 0 ${large} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`,
    `L ${x3.toFixed(2)} ${y3.toFixed(2)}`,
    `A ${rIn} ${rIn} 0 ${large} 0 ${x4.toFixed(2)} ${y4.toFixed(2)}`,
    "Z",
  ].join(" ");
}

function radialTextAngle(deg) {
  // Normalize into (-180, 180]; flip left-half labels so text reads upright left-to-right.
  let a = ((deg % 360) + 540) % 360 - 180;
  if (a > 90 || a < -90) a += 180;
  return a;
}

function fitFontSize(text, maxPx, baseSize, minSize = 6.2) {
  const len = String(text || "").length;
  if (len <= 0) return baseSize;
  const est = len * baseSize * 0.62;
  if (est <= maxPx) return baseSize;
  return Math.max(minSize, (maxPx / (len * 0.62)));
}

/**
 * Interactive 3-Ring SVG Emotion Wheel (Web) faithfully modeled on the ISU Wheel of Emotions:
 *   6 core families · 36 middle emotions · 72 outer emotions (114 cells total).
 *
 * - Default overview renders all 3 concentric rings in exact ISU proportions
 *   (Anger 80° · Disgust 40° · Sad 60° · Happy 80° · Surprise 40° · Fear 60°).
 * - Tapping any family zooms into a wide, ultra-legible 220° 3-ring radial fan showing
 *   every middle + outer word cleanly without clipping or overlap, plus structured
 *   thumb-friendly chips underneath.
 */
export default function EmotionWheel({
  selected = [],
  onToggle,
  focusedFamily: controlledFamily,
  onFocusFamily,
  lastWord: controlledLastWord,
  onLastWord,
}) {
  const families = useMemo(() => emotionWheelData(), []);
  const [internalFamily, setInternalFamily] = useState(null);
  const [internalLast, setInternalLast] = useState(null);
  const [hoveredKey, setHoveredKey] = useState(null);

  const focusedFamily = controlledFamily !== undefined ? controlledFamily : internalFamily;
  const setFocusedFamily = onFocusFamily || setInternalFamily;
  const lastWord = controlledLastWord !== undefined ? controlledLastWord : internalLast;
  const setLastWord = onLastWord || setInternalLast;

  const selectedSet = useMemo(
    () => new Set(selected.map((w) => String(w).trim().toLowerCase())),
    [selected]
  );

  const totalMiddle = useMemo(
    () => families.reduce((sum, f) => sum + f.middle.length, 0),
    [families]
  );

  // Build proportional 3-ring overview angles starting with Anger centered at top (-90°).
  const overviewSlices = useMemo(() => {
    const unitDeg = 360 / totalMiddle; // 10° per middle slice, 5° per outer slice
    let cursor = -90 - (families[0].middle.length * unitDeg) / 2;
    return families.map((fam) => {
      const span = fam.middle.length * unitDeg;
      const fStart = cursor;
      const fEnd = cursor + span;
      cursor = fEnd;
      const middle = fam.middle.map((mid, mi) => {
        const mStart = fStart + mi * unitDeg;
        const mEnd = mStart + unitDeg;
        const oSpan = unitDeg / mid.outer.length;
        const outer = mid.outer.map((out, oi) => {
          const oStart = mStart + oi * oSpan;
          const oEnd = oStart + oSpan;
          return { ...out, startDeg: oStart, endDeg: oEnd, midDeg: (oStart + oEnd) / 2 };
        });
        return { ...mid, startDeg: mStart, endDeg: mEnd, midDeg: (mStart + mEnd) / 2, outer };
      });
      return { ...fam, startDeg: fStart, endDeg: fEnd, midDeg: (fStart + fEnd) / 2, middle };
    });
  }, [families, totalMiddle]);

  const activeFamily = focusedFamily
    ? overviewSlices.find((f) => f.group === focusedFamily) || null
    : null;

  // Build wide magnified 220° radial fan for the currently focused family.
  const fanData = useMemo(() => {
    if (!activeFamily) return null;
    const totalSpan = FAN_END - FAN_START;
    const mCount = activeFamily.middle.length;
    const mSpan = totalSpan / mCount;
    const middle = activeFamily.middle.map((mid, mi) => {
      const mStart = FAN_START + mi * mSpan;
      const mEnd = mStart + mSpan;
      const oSpan = mSpan / mid.outer.length;
      const outer = mid.outer.map((out, oi) => {
        const oStart = mStart + oi * oSpan;
        const oEnd = oStart + oSpan;
        return { ...out, startDeg: oStart, endDeg: oEnd, midDeg: (oStart + oEnd) / 2 };
      });
      return { ...mid, startDeg: mStart, endDeg: mEnd, midDeg: (mStart + mEnd) / 2, outer };
    });
    return { ...activeFamily, startDeg: FAN_START, endDeg: FAN_END, midDeg: (FAN_START + FAN_END) / 2, middle };
  }, [activeFamily]);

  const activeInfo = lastWord ? lookupEmotion(lastWord) : null;

  const handleToggleNode = (nodeId, word, familyGroup) => {
    if (!focusedFamily) setFocusedFamily(familyGroup);
    setLastWord(nodeId || word);
    onToggle?.(word);
  };

  return (
    <View style={{ alignItems: "center", width: "100%" }}>
      {/* Top mode bar */}
      <View
        style={{
          width: "100%",
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: 6,
          minHeight: 32,
          paddingRight: 8,
        }}
      >
        {activeFamily ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => setFocusedFamily(null)}
            style={({ pressed }) => ({
              minHeight: 34,
              paddingHorizontal: 11,
              borderRadius: 999,
              backgroundColor: C.surface,
              borderWidth: 1,
              borderColor: C.line,
              justifyContent: "center",
              opacity: pressed ? 0.72 : 1,
            })}
          >
            <Text style={{ fontFamily: SANS, fontSize: 13, fontWeight: "600", color: C.ink }}>
              ‹ All 6 families
            </Text>
          </Pressable>
        ) : (
          <Text style={{ fontFamily: MONO, fontSize: 10.5, letterSpacing: 1, color: C.soft }}>
            6 CORE · 36 MIDDLE · 72 OUTER
          </Text>
        )}
        {activeFamily ? (
          <Text style={{ fontFamily: MONO, fontSize: 10.5, letterSpacing: 1, color: activeFamily.color, fontWeight: "700" }}>
            {activeFamily.group.toUpperCase()} ({activeFamily.middle.length} · {activeFamily.middle.length * 2})
          </Text>
        ) : null}
      </View>

      {/* Interactive SVG Wheel / Focused Fan */}
      <View style={{ width: "100%", maxWidth: 440, alignItems: "center" }}>
        {!fanData ? (
          <svg
            viewBox="0 0 480 480"
            role="img"
            aria-label="Interactive three-ring Wheel of Emotions with 6 core families, 36 middle emotions, and 72 outer emotions"
            style={{ width: "100%", height: "auto", display: "block", touchAction: "manipulation", userSelect: "none" }}
          >
            {overviewSlices.map((fam) => {
              const famSelectedCount = fam.words.filter((w) => selectedSet.has(w.word)).length;
              const isCoreSel = selectedSet.has(fam.group.toLowerCase());
              const famHovered = hoveredKey === `core:${fam.id}`;
              const [cxTxt, cyTxt] = polar(O_CX, O_CY, (O_CORE_IN + O_CORE_OUT) / 2, fam.midDeg);
              const coreAngle = radialTextAngle(fam.midDeg);

              return (
                <g key={fam.id}>
                  {/* Outer ring (72 slices) */}
                  {fam.middle.flatMap((mid) =>
                    mid.outer.map((out) => {
                      const on = selectedSet.has(out.word);
                      const hov = hoveredKey === out.id;
                      const d = donutSectorPath(O_CX, O_CY, O_OUT_IN, O_OUT_OUT, out.startDeg, out.endDeg);
                      return (
                        <path
                          key={out.id}
                          d={d}
                          fill={on ? fam.color : hov ? fam.ringMid : fam.ringOuter}
                          stroke="#FFFFFF"
                          strokeWidth={on ? 1.4 : 0.8}
                          style={{ cursor: "pointer", transition: "fill 140ms ease" }}
                          onMouseEnter={() => setHoveredKey(out.id)}
                          onMouseLeave={() => setHoveredKey(null)}
                          onClick={() => handleToggleNode(out.id, out.word, fam.group)}
                        >
                          <title>{`${fam.group} › ${mid.label} › ${out.label}`}</title>
                        </path>
                      );
                    })
                  )}

                  {/* Middle ring (36 labeled slices) */}
                  {fam.middle.map((mid) => {
                    const on = selectedSet.has(mid.word);
                    const hov = hoveredKey === mid.id;
                    const d = donutSectorPath(O_CX, O_CY, O_MID_IN, O_MID_OUT, mid.startDeg, mid.endDeg);
                    const [mx, my] = polar(O_CX, O_CY, (O_MID_IN + O_MID_OUT) / 2, mid.midDeg);
                    const mRot = radialTextAngle(mid.midDeg);
                    const fSize = fitFontSize(mid.label, 74, 8.6, 6.4);
                    return (
                      <g
                        key={mid.id}
                        style={{ cursor: "pointer" }}
                        onMouseEnter={() => setHoveredKey(mid.id)}
                        onMouseLeave={() => setHoveredKey(null)}
                        onClick={() => setFocusedFamily(fam.group)}
                      >
                        <title>{`${fam.group} › ${mid.label} — tap to zoom`}</title>
                        <path
                          d={d}
                          fill={on ? fam.color : hov ? fam.ringOuter : fam.ringMid}
                          stroke="#FFFFFF"
                          strokeWidth={1.0}
                          style={{ transition: "fill 140ms ease" }}
                        />
                        <text
                          x={mx}
                          y={my}
                          textAnchor="middle"
                          dominantBaseline="central"
                          transform={`rotate(${mRot.toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)})`}
                          fill={on ? "#FFFFFF" : "#1A2322"}
                          style={{
                            fontFamily: "system-ui, -apple-system, sans-serif",
                            fontSize: fSize,
                            fontWeight: on ? 700 : 600,
                            pointerEvents: "none",
                          }}
                        >
                          {mid.label.toUpperCase()}
                        </text>
                      </g>
                    );
                  })}

                  {/* Core inner ring (6 bold slices) */}
                  <g
                    style={{ cursor: "pointer" }}
                    onMouseEnter={() => setHoveredKey(`core:${fam.id}`)}
                    onMouseLeave={() => setHoveredKey(null)}
                    onClick={() => setFocusedFamily(fam.group)}
                  >
                    <title>{`${fam.group} — tap to zoom into all ${fam.middle.length * 3} emotions`}</title>
                    <path
                      d={donutSectorPath(O_CX, O_CY, O_CORE_IN, O_CORE_OUT, fam.startDeg, fam.endDeg)}
                      fill={fam.coreFill || fam.color}
                      stroke="#FFFFFF"
                      strokeWidth={isCoreSel || famHovered ? 2.4 : 1.6}
                      opacity={famHovered ? 0.92 : 1}
                    />
                    <text
                      x={cxTxt}
                      y={cyTxt}
                      textAnchor="middle"
                      dominantBaseline="central"
                      transform={`rotate(${coreAngle.toFixed(1)} ${cxTxt.toFixed(1)} ${cyTxt.toFixed(1)})`}
                      fill={fam.coreInk || "#FFFFFF"}
                      style={{
                        fontFamily: "system-ui, -apple-system, sans-serif",
                        fontSize: fam.middle.length <= 4 ? 10 : 12.5,
                        fontWeight: 800,
                        letterSpacing: 0.7,
                        pointerEvents: "none",
                      }}
                    >
                      {fam.group.toUpperCase()}
                    </text>
                    {famSelectedCount > 0 ? (
                      <text
                        x={polar(O_CX, O_CY, O_CORE_IN + 12, fam.midDeg)[0]}
                        y={polar(O_CX, O_CY, O_CORE_IN + 12, fam.midDeg)[1]}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fill={fam.coreInk || "#FFFFFF"}
                        style={{
                          fontFamily: "monospace",
                          fontSize: 8.5,
                          fontWeight: 700,
                          pointerEvents: "none",
                        }}
                      >
                        •{famSelectedCount}
                      </text>
                    ) : null}
                  </g>
                </g>
              );
            })}

            {/* Center hub */}
            <circle cx={O_CX} cy={O_CY} r={O_HUB} fill={C.porcelain} stroke={C.line} strokeWidth={1.6} />
            <text
              x={O_CX}
              y={O_CY - 5}
              textAnchor="middle"
              dominantBaseline="central"
              fill={C.ink}
              style={{ fontFamily: "system-ui, sans-serif", fontSize: 8.8, fontWeight: 700, letterSpacing: 0.6 }}
            >
              TAP A
            </text>
            <text
              x={O_CX}
              y={O_CY + 6}
              textAnchor="middle"
              dominantBaseline="central"
              fill={C.soft}
              style={{ fontFamily: "system-ui, sans-serif", fontSize: 8.2, fontWeight: 600, letterSpacing: 0.5 }}
            >
              FAMILY
            </text>
          </svg>
        ) : (
          <svg
            viewBox="0 0 500 364"
            role="img"
            aria-label={`Zoomed ${fanData.group} fan showing core, middle, and outer emotions`}
            style={{ width: "100%", height: "auto", display: "block", touchAction: "manipulation", userSelect: "none" }}
          >
            {/* Core band */}
            <g
              style={{ cursor: "pointer" }}
              onClick={() => handleToggleNode(fanData.id, fanData.group.toLowerCase(), fanData.group)}
            >
              <path
                d={donutSectorPath(F_CX, F_CY, F_CORE_IN, F_CORE_OUT, fanData.startDeg, fanData.endDeg)}
                fill={fanData.coreFill || fanData.color}
                stroke={selectedSet.has(fanData.group.toLowerCase()) ? "#1A2322" : "#FFFFFF"}
                strokeWidth={selectedSet.has(fanData.group.toLowerCase()) ? 2.4 : 1.6}
              />
              <text
                x={F_CX}
                y={F_CY - (F_CORE_IN + F_CORE_OUT) / 2}
                textAnchor="middle"
                dominantBaseline="central"
                fill={fanData.coreInk || "#FFFFFF"}
                style={{
                  fontFamily: "system-ui, -apple-system, sans-serif",
                  fontSize: 15,
                  fontWeight: 800,
                  letterSpacing: 1.6,
                  pointerEvents: "none",
                }}
              >
                {fanData.group.toUpperCase()}
              </text>
            </g>

            {/* Magnified middle ring */}
            {fanData.middle.map((mid) => {
              const on = selectedSet.has(mid.word);
              const hov = hoveredKey === mid.id;
              const [mx, my] = polar(F_CX, F_CY, (F_MID_IN + F_MID_OUT) / 2, mid.midDeg);
              const mRot = radialTextAngle(mid.midDeg);
              const mSize = fitFontSize(mid.label, 62, 10.2, 7.6);
              return (
                <g
                  key={mid.id}
                  style={{ cursor: "pointer" }}
                  onMouseEnter={() => setHoveredKey(mid.id)}
                  onMouseLeave={() => setHoveredKey(null)}
                  onClick={() => handleToggleNode(mid.id, mid.word, fanData.group)}
                >
                  <title>{`${fanData.group} › ${mid.label}`}</title>
                  <path
                    d={donutSectorPath(F_CX, F_CY, F_MID_IN, F_MID_OUT, mid.startDeg, mid.endDeg)}
                    fill={on ? fanData.color : hov ? fanData.ringOuter : fanData.ringMid}
                    stroke="#FFFFFF"
                    strokeWidth={1.6}
                    style={{ transition: "fill 140ms ease" }}
                  />
                  <text
                    x={mx}
                    y={my}
                    textAnchor="middle"
                    dominantBaseline="central"
                    transform={`rotate(${mRot.toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)})`}
                    fill={on ? "#FFFFFF" : "#1A2322"}
                    style={{
                      fontFamily: "system-ui, -apple-system, sans-serif",
                      fontSize: mSize,
                      fontWeight: on ? 800 : 700,
                      pointerEvents: "none",
                    }}
                  >
                    {mid.label.toUpperCase()}
                  </text>
                </g>
              );
            })}

            {/* Magnified outer ring */}
            {fanData.middle.flatMap((mid) =>
              mid.outer.map((out) => {
                const on = selectedSet.has(out.word);
                const hov = hoveredKey === out.id;
                const [ox, oy] = polar(F_CX, F_CY, (F_OUT_IN + F_OUT_OUT) / 2, out.midDeg);
                const oRot = radialTextAngle(out.midDeg);
                const oSize = fitFontSize(out.label, 62, 9.0, 6.6);
                return (
                  <g
                    key={out.id}
                    style={{ cursor: "pointer" }}
                    onMouseEnter={() => setHoveredKey(out.id)}
                    onMouseLeave={() => setHoveredKey(null)}
                    onClick={() => handleToggleNode(out.id, out.word, fanData.group)}
                  >
                    <title>{`${fanData.group} › ${mid.label} › ${out.label}`}</title>
                    <path
                      d={donutSectorPath(F_CX, F_CY, F_OUT_IN, F_OUT_OUT, out.startDeg, out.endDeg)}
                      fill={on ? fanData.color : hov ? fanData.ringMid : fanData.ringOuter}
                      stroke="#FFFFFF"
                      strokeWidth={1.3}
                      style={{ transition: "fill 140ms ease" }}
                    />
                    <text
                      x={ox}
                      y={oy}
                      textAnchor="middle"
                      dominantBaseline="central"
                      transform={`rotate(${oRot.toFixed(1)} ${ox.toFixed(1)} ${oy.toFixed(1)})`}
                      fill={on ? "#FFFFFF" : "#1A2322"}
                      style={{
                        fontFamily: "system-ui, -apple-system, sans-serif",
                        fontSize: oSize,
                        fontWeight: on ? 800 : 600,
                        pointerEvents: "none",
                      }}
                    >
                      {out.label.toUpperCase()}
                    </text>
                  </g>
                );
              })
            )}

            {/* Center Back-to-all hub */}
            <g style={{ cursor: "pointer" }} onClick={() => setFocusedFamily(null)}>
              <circle cx={F_CX} cy={F_CY} r={F_HUB} fill={C.porcelain} stroke={fanData.color} strokeWidth={1.8} />
              <text
                x={F_CX}
                y={F_CY - 4}
                textAnchor="middle"
                dominantBaseline="central"
                fill={fanData.color}
                style={{ fontFamily: "system-ui, sans-serif", fontSize: 10, fontWeight: 800 }}
              >
                ‹ ALL
              </text>
              <text
                x={F_CX}
                y={F_CY + 8}
                textAnchor="middle"
                dominantBaseline="central"
                fill={C.soft}
                style={{ fontFamily: "monospace", fontSize: 8.2, fontWeight: 700 }}
              >
                6
              </text>
            </g>
          </svg>
        )}
      </View>

      {/* Core family quick-jump pills */}
      <View style={{ width: "100%", flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 6, marginTop: 8 }}>
        {overviewSlices.map((fam) => {
          const isFocused = focusedFamily === fam.group;
          const count = fam.words.filter((w) => selectedSet.has(w.word)).length
            + (selectedSet.has(fam.group.toLowerCase()) ? 1 : 0);
          return (
            <Pressable
              key={fam.id}
              accessibilityRole="button"
              accessibilityState={{ selected: isFocused }}
              onPress={() => setFocusedFamily(isFocused ? null : fam.group)}
              style={{
                minHeight: 38,
                paddingHorizontal: 12,
                borderRadius: 999,
                backgroundColor: isFocused ? fam.color : fam.ringOuter,
                borderWidth: 1,
                borderColor: isFocused ? fam.color : fam.ringMid,
                justifyContent: "center",
              }}
            >
              <Text
                style={{
                  fontFamily: SANS,
                  fontSize: 13,
                  fontWeight: "700",
                  color: isFocused ? "#FFFFFF" : "#1A2322",
                }}
              >
                {fam.group}
                {count > 0 ? ` (${count})` : ""}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Active family full hierarchy list (middle -> 2 outer chips) */}
      {activeFamily ? (
        <View
          style={{
            width: "100%",
            marginTop: 12,
            backgroundColor: C.surface,
            borderWidth: 1,
            borderColor: C.line,
            borderRadius: 14,
            padding: 13,
          }}
        >
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
            <Text style={{ fontFamily: SANS, fontSize: 16, fontWeight: "700", color: activeFamily.color }}>
              {activeFamily.group}
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => handleToggleNode(activeFamily.id, activeFamily.group.toLowerCase(), activeFamily.group)}
              style={{
                minHeight: 32,
                paddingHorizontal: 10,
                borderRadius: 999,
                backgroundColor: selectedSet.has(activeFamily.group.toLowerCase()) ? activeFamily.color : C.porcelain,
                borderWidth: 1,
                borderColor: selectedSet.has(activeFamily.group.toLowerCase()) ? activeFamily.color : C.line,
                justifyContent: "center",
              }}
            >
              <Text
                style={{
                  fontFamily: SANS,
                  fontSize: 12,
                  fontWeight: "600",
                  color: selectedSet.has(activeFamily.group.toLowerCase()) ? "#FFFFFF" : C.ink,
                }}
              >
                {selectedSet.has(activeFamily.group.toLowerCase()) ? "Selected ✓" : `Select "${activeFamily.group}"`}
              </Text>
            </Pressable>
          </View>
          <Text style={{ fontFamily: SANS, fontSize: 13.5, lineHeight: 19, color: C.soft, marginTop: 4, marginBottom: 10 }}>
            {activeFamily.prompt}
          </Text>

          <View style={{ gap: 8 }}>
            {activeFamily.middle.map((mid) => {
              const midOn = selectedSet.has(mid.word);
              return (
                <View
                  key={mid.id}
                  style={{
                    backgroundColor: activeFamily.ringOuter,
                    borderWidth: 1,
                    borderColor: activeFamily.ringMid,
                    borderRadius: 11,
                    padding: 8,
                    flexDirection: "row",
                    flexWrap: "wrap",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  <Pressable
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: midOn }}
                    onPress={() => handleToggleNode(mid.id, mid.word, activeFamily.group)}
                    style={{
                      minHeight: 38,
                      paddingHorizontal: 12,
                      borderRadius: 999,
                      backgroundColor: midOn ? activeFamily.color : activeFamily.ringMid,
                      borderWidth: 1,
                      borderColor: activeFamily.color,
                      justifyContent: "center",
                    }}
                  >
                    <Text style={{ fontFamily: SANS, fontSize: 13.5, fontWeight: "700", color: midOn ? "#FFFFFF" : "#1A2322" }}>
                      {mid.label}
                    </Text>
                  </Pressable>
                  <Text style={{ fontFamily: MONO, fontSize: 11, color: "#1A2322", opacity: 0.55 }}>→</Text>
                  {mid.outer.map((out) => {
                    const outOn = selectedSet.has(out.word);
                    return (
                      <Pressable
                        key={out.id}
                        accessibilityRole="checkbox"
                        accessibilityState={{ checked: outOn }}
                        onPress={() => handleToggleNode(out.id, out.word, activeFamily.group)}
                        style={{
                          minHeight: 38,
                          paddingHorizontal: 11,
                          borderRadius: 999,
                          backgroundColor: outOn ? activeFamily.color : "#FFFFFF",
                          borderWidth: 1,
                          borderColor: outOn ? activeFamily.color : activeFamily.ringMid,
                          justifyContent: "center",
                        }}
                      >
                        <Text style={{ fontFamily: SANS, fontSize: 13, fontWeight: outOn ? "700" : "500", color: outOn ? "#FFFFFF" : "#1A2322" }}>
                          {out.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              );
            })}
          </View>
        </View>
      ) : (
        <Text style={{ fontFamily: SANS, fontSize: 13.5, lineHeight: 19, color: C.soft, textAlign: "center", marginTop: 10 }}>
          Tap any core slice or pill above to zoom into its middle and outer emotions.
        </Text>
      )}

      {/* Meaning & path card for most recently tapped word */}
      {activeInfo ? (
        <View
          style={{
            width: "100%",
            marginTop: 10,
            backgroundColor: C.honey,
            borderWidth: 1,
            borderColor: C.line,
            borderRadius: 12,
            paddingVertical: 10,
            paddingHorizontal: 13,
          }}
        >
          <Text style={{ fontFamily: MONO, fontSize: 10, fontWeight: "700", letterSpacing: 1.1, color: C.warn }}>
            {(activeInfo.path || [activeInfo.family, activeInfo.label || activeInfo.word]).join(" › ").toUpperCase()}
          </Text>
          <Text style={{ fontFamily: SANS, fontSize: 14, lineHeight: 19.5, color: C.ink, marginTop: 3 }}>
            {activeInfo.meaning}
          </Text>
        </View>
      ) : null}
    </View>
  );
}
