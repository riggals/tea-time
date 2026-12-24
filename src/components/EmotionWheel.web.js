import React, { useMemo, useState } from "react";
import { View, Text, Pressable } from "react-native";
import { C, MONO, SANS } from "../theme";
import { emotionWheelData, lookupEmotion } from "../content";

const CX = 220;
const CY = 220;
const R_HUB = 44;
const R_INNER_IN = 47;
const R_INNER_OUT = 104;
const R_OUTER_IN = 108;
const R_OUTER_OUT = 204;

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

function mixHex(hex, targetHex, amount) {
  const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const a = p(hex);
  const b = p(targetHex);
  return (
    "#" +
    a
      .map((v, i) =>
        Math.round(v * (1 - amount) + b[i] * amount)
          .toString(16)
          .padStart(2, "0")
      )
      .join("")
  );
}

/**
 * Interactive SVG Emotion Wheel (Web).
 * - Inner ring: 6 core emotion families from src/content.js (exact WCAG-AA palette).
 * - Outer ring: all nuanced words grouped cleanly beneath each family.
 * - Tapping a family focuses it, softly dims other families, and reveals its prompt + accessible chips.
 * - Tapping any emotion toggles multi-select and shows a plain-language meaning nudge.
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
    () => new Set(selected.map((w) => String(w).toLowerCase())),
    [selected]
  );

  const slices = useMemo(() => {
    const famSpan = 360 / families.length;
    const gapFam = 1.4;
    const gapWord = 0.7;
    return families.map((fam, fi) => {
      const fStart = -90 + fi * famSpan + gapFam / 2;
      const fEnd = -90 + (fi + 1) * famSpan - gapFam / 2;
      const fMid = (fStart + fEnd) / 2;
      const wordSpan = (fEnd - fStart) / fam.words.length;
      const words = fam.words.map((w, wi) => {
        const wStart = fStart + wi * wordSpan + gapWord / 2;
        const wEnd = fStart + (wi + 1) * wordSpan - gapWord / 2;
        const wMid = (wStart + wEnd) / 2;
        return { ...w, startDeg: wStart, endDeg: wEnd, midDeg: wMid };
      });
      return { ...fam, startDeg: fStart, endDeg: fEnd, midDeg: fMid, words };
    });
  }, [families]);

  const activeFamilyObj = focusedFamily
    ? slices.find((f) => f.group === focusedFamily) || null
    : null;
  const activeInfo = lastWord ? lookupEmotion(lastWord) : null;

  const handleFamilyPress = (group) => {
    setFocusedFamily(focusedFamily === group ? null : group);
  };

  const handleWordPress = (word, familyGroup) => {
    if (!focusedFamily) setFocusedFamily(familyGroup);
    setLastWord(word);
    onToggle?.(word);
  };

  const wheelSizeStyle = {
    width: "100%",
    maxWidth: 344,
    height: "auto",
    display: "block",
    marginLeft: "auto",
    marginRight: "auto",
    userSelect: "none",
    WebkitTapHighlightColor: "transparent",
  };

  return (
    <View>
      {/* Dynamic SVG circular wheel */}
      <View style={{ alignItems: "center", justifyContent: "center", marginVertical: 4 }}>
        <svg
          viewBox="0 0 440 440"
          role="group"
          aria-label="Interactive emotion wheel. Tap a core feeling family to explore its words, then tap any emotion to select it."
          style={wheelSizeStyle}
        >
          {/* subtle backdrop ring */}
          <circle cx={CX} cy={CY} r={R_OUTER_OUT + 6} fill="#FFFFFF" stroke={C.line} strokeWidth="1.2" />

          {slices.map((fam) => {
            const isFocused = focusedFamily === fam.group;
            const isDimmed = focusedFamily && !isFocused;
            const familySelectedCount = fam.words.filter((w) =>
              selectedSet.has(w.word.toLowerCase())
            ).length;
            const outerTint = mixHex(fam.color, "#FFFFFF", 0.86);
            const outerHover = mixHex(fam.color, "#FFFFFF", 0.74);
            const outerText = mixHex(fam.color, "#162624", 0.34);
            const innerR_out = isFocused ? R_INNER_OUT + 2 : R_INNER_OUT;
            const outerR_in = isFocused ? R_OUTER_IN + 1 : R_OUTER_IN;
            const outerR_out = isFocused ? R_OUTER_OUT + 6 : R_OUTER_OUT;
            const innerLabelR = (R_INNER_IN + innerR_out) / 2;
            const outerLabelR = (outerR_in + outerR_out) / 2;
            const [fx, fy] = polar(CX, CY, innerLabelR, fam.midDeg);

            return (
              <g
                key={fam.group}
                style={{
                  opacity: isDimmed ? 0.28 : 1,
                  transition: "opacity 220ms ease",
                }}
              >
                {/* Inner core family wedge */}
                <path
                  d={donutSectorPath(CX, CY, R_INNER_IN, innerR_out, fam.startDeg, fam.endDeg)}
                  fill={hoveredKey === "fam:" + fam.group ? mixHex(fam.color, "#000000", 0.12) : fam.color}
                  stroke="#FFFFFF"
                  strokeWidth={isFocused ? 2.6 : 1.4}
                  style={{ cursor: "pointer", transition: "all 200ms ease" }}
                  onClick={() => handleFamilyPress(fam.group)}
                  onMouseEnter={() => setHoveredKey("fam:" + fam.group)}
                  onMouseLeave={() => setHoveredKey(null)}
                />
                <text
                  x={fx}
                  y={fy}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill="#FFFFFF"
                  style={{
                    fontFamily: "system-ui, -apple-system, sans-serif",
                    fontSize: isFocused ? "12.5px" : "11.5px",
                    fontWeight: "700",
                    letterSpacing: "0.1px",
                    pointerEvents: "none",
                  }}
                >
                  {fam.group}
                </text>
                {familySelectedCount > 0 ? (
                  <g style={{ pointerEvents: "none" }}>
                    <circle
                      cx={fx}
                      cy={fy + 15}
                      r={7.5}
                      fill="rgba(255,255,255,0.92)"
                    />
                    <text
                      x={fx}
                      y={fy + 15}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fill={fam.color}
                      style={{
                        fontFamily: "ui-monospace, monospace",
                        fontSize: "9px",
                        fontWeight: "700",
                      }}
                    >
                      {familySelectedCount}
                    </text>
                  </g>
                ) : null}

                {/* Outer nuanced emotion wedges */}
                {fam.words.map((w) => {
                  const isSel = selectedSet.has(w.word.toLowerCase());
                  const isHov = hoveredKey === "w:" + w.word;
                  const [tx, ty] = polar(CX, CY, outerLabelR, w.midDeg);
                  const normDeg = ((w.midDeg % 360) + 360) % 360;
                  const isLeft = normDeg > 90 && normDeg < 270;
                  const rot = isLeft ? w.midDeg + 180 : w.midDeg;
                  const fill = isSel ? fam.color : isHov ? outerHover : outerTint;
                  const labelFill = isSel ? "#FFFFFF" : outerText;

                  return (
                    <g key={w.word}>
                      <path
                        d={donutSectorPath(CX, CY, outerR_in, outerR_out, w.startDeg, w.endDeg)}
                        fill={fill}
                        stroke="#FFFFFF"
                        strokeWidth={isSel ? 1.8 : 1.0}
                        style={{ cursor: "pointer", transition: "all 180ms ease" }}
                        onClick={() => handleWordPress(w.word, fam.group)}
                        onMouseEnter={() => setHoveredKey("w:" + w.word)}
                        onMouseLeave={() => setHoveredKey(null)}
                      />
                      <text
                        x={tx}
                        y={ty}
                        textAnchor="middle"
                        dominantBaseline="central"
                        transform={`rotate(${rot.toFixed(2)}, ${tx.toFixed(2)}, ${ty.toFixed(2)})`}
                        fill={labelFill}
                        style={{
                          fontFamily: "system-ui, -apple-system, sans-serif",
                          fontSize: w.word.length > 12 ? "8.6px" : "9.5px",
                          fontWeight: isSel ? "700" : isFocused ? "600" : "500",
                          pointerEvents: "none",
                        }}
                      >
                        {w.word}
                      </text>
                    </g>
                  );
                })}
              </g>
            );
          })}

          {/* Interactive center hub */}
          <g
            style={{ cursor: focusedFamily ? "pointer" : "default" }}
            onClick={() => {
              if (focusedFamily) setFocusedFamily(null);
            }}
          >
            <circle
              cx={CX}
              cy={CY}
              r={R_HUB}
              fill={focusedFamily ? C.porcelain : C.surface}
              stroke={activeFamilyObj ? activeFamilyObj.color : C.line}
              strokeWidth={activeFamilyObj ? 2.4 : 1.4}
              style={{ transition: "all 200ms ease" }}
            />
            {activeFamilyObj ? (
              <>
                <text
                  x={CX}
                  y={CY - 7}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill={activeFamilyObj.color}
                  style={{ fontFamily: "system-ui, -apple-system, sans-serif", fontSize: "12.5px", fontWeight: "700", pointerEvents: "none" }}
                >
                  {activeFamilyObj.group}
                </text>
                <text
                  x={CX}
                  y={CY + 10}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill={C.soft}
                  style={{ fontFamily: "ui-monospace, monospace", fontSize: "8.8px", fontWeight: "700", letterSpacing: "0.7px", pointerEvents: "none" }}
                >
                  SHOW ALL
                </text>
              </>
            ) : (
              <>
                <text
                  x={CX}
                  y={CY - 6}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill={C.ink}
                  style={{ fontFamily: "system-ui, -apple-system, sans-serif", fontSize: "11px", fontWeight: "700", pointerEvents: "none" }}
                >
                  Tap a
                </text>
                <text
                  x={CX}
                  y={CY + 8}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill={C.ink}
                  style={{ fontFamily: "system-ui, -apple-system, sans-serif", fontSize: "11px", fontWeight: "700", pointerEvents: "none" }}
                >
                  slice
                </text>
              </>
            )}
          </g>
        </svg>
      </View>

      {/* Accessible family tabs directly under wheel */}
      <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 6, marginTop: 8 }}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ selected: !focusedFamily }}
          onPress={() => setFocusedFamily(null)}
          style={{
            minHeight: 36,
            paddingHorizontal: 11,
            borderRadius: 999,
            justifyContent: "center",
            backgroundColor: !focusedFamily ? C.ink : C.surface,
            borderWidth: 1,
            borderColor: !focusedFamily ? C.ink : C.line,
          }}
        >
          <Text style={{ fontFamily: SANS, fontSize: 12.5, fontWeight: !focusedFamily ? "700" : "500", color: !focusedFamily ? "#FFFFFF" : C.ink }}>
            All
          </Text>
        </Pressable>
        {families.map((fam) => {
          const on = focusedFamily === fam.group;
          return (
            <Pressable
              key={fam.group}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              onPress={() => handleFamilyPress(fam.group)}
              style={{
                minHeight: 36,
                paddingHorizontal: 11,
                borderRadius: 999,
                justifyContent: "center",
                backgroundColor: on ? fam.color : C.surface,
                borderWidth: 1,
                borderColor: on ? fam.color : C.line,
              }}
            >
              <Text style={{ fontFamily: SANS, fontSize: 12.5, fontWeight: on ? "700" : "600", color: on ? "#FFFFFF" : fam.color }}>
                {fam.group}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Focused family prompt + large tappable accessible chips */}
      {activeFamilyObj ? (
        <View
          style={{
            marginTop: 12,
            backgroundColor: C.surface,
            borderWidth: 1,
            borderColor: C.line,
            borderLeftWidth: 4,
            borderLeftColor: activeFamilyObj.color,
            borderRadius: 14,
            padding: 13,
          }}
        >
          <Text style={{ fontFamily: MONO, fontSize: 10, fontWeight: "700", letterSpacing: 1.3, color: activeFamilyObj.color }}>
            {activeFamilyObj.group.toUpperCase()}
          </Text>
          <Text style={{ fontFamily: SANS, fontSize: 14, lineHeight: 19, color: C.soft, marginTop: 4 }}>
            {activeFamilyObj.prompt}
          </Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 7, marginTop: 10 }}>
            {activeFamilyObj.words.map((w) => {
              const on = selectedSet.has(w.word.toLowerCase());
              return (
                <Pressable
                  key={w.word}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                  onPress={() => handleWordPress(w.word, activeFamilyObj.group)}
                  style={({ pressed }) => ({
                    minHeight: 38,
                    paddingHorizontal: 13,
                    paddingVertical: 7,
                    borderRadius: 999,
                    backgroundColor: on ? activeFamilyObj.color : C.porcelain,
                    borderWidth: 1,
                    borderColor: on ? activeFamilyObj.color : C.line,
                    justifyContent: "center",
                    opacity: pressed ? 0.72 : 1,
                  })}
                >
                  <Text
                    style={{
                      fontFamily: SANS,
                      fontSize: 14,
                      fontWeight: on ? "700" : "500",
                      color: on ? "#FFFFFF" : C.ink,
                    }}
                  >
                    {w.word}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : null}

      {/* Plain-language meaning card for the most recently tapped emotion */}
      {activeInfo ? (
        <View
          style={{
            marginTop: 10,
            backgroundColor: C.honey,
            borderWidth: 1,
            borderColor: C.line,
            borderRadius: 12,
            paddingVertical: 10,
            paddingHorizontal: 13,
          }}
        >
          <Text style={{ fontFamily: MONO, fontSize: 10, fontWeight: "700", letterSpacing: 1.2, color: C.warn }}>
            {activeInfo.family.toUpperCase()} · {activeInfo.word.toUpperCase()}
          </Text>
          <Text style={{ fontFamily: SANS, fontSize: 14, lineHeight: 19.5, color: C.ink, marginTop: 3 }}>
            {activeInfo.meaning}
          </Text>
        </View>
      ) : null}
    </View>
  );
}
