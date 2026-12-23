import React from "react";
import { View, Text, TextInput, Pressable } from "react-native";
import { C, MONO, SANS, PHASE } from "./theme";
import { FEELINGS } from "./content";

export function Eyebrow({ children, color = C.soft, style }) {
  return (
    <Text
      style={[
        {
          fontFamily: MONO,
          fontSize: 11,
          letterSpacing: 1.8,
          color,
        },
        style,
      ]}
    >
      {String(children).toUpperCase()}
    </Text>
  );
}

export function Display({ children, style, color = C.ink, size = 30 }) {
  return (
    <Text
      style={[
        {
          fontFamily: SANS,
          fontSize: size,
          fontWeight: "700",
          letterSpacing: -1,
          lineHeight: size * 1.12,
          color,
        },
        style,
      ]}
    >
      {children}
    </Text>
  );
}

export function Body({ children, style, color = C.soft, size = 16 }) {
  return (
    <Text
      style={[{ fontFamily: SANS, fontSize: size, lineHeight: size * 1.55, color }, style]}
    >
      {children}
    </Text>
  );
}

export function Btn({
  children,
  onPress,
  tone = "solid",
  color = C.ink,
  disabled,
  full,
  small,
  accessibilityLabel,
}) {
  const tones = {
    solid: { bg: color, fg: "#fff", border: color },
    quiet: { bg: C.surface, fg: C.ink, border: C.line },
    ghost: { bg: "transparent", fg: color, border: "transparent" },
    light: { bg: C.surface, fg: C.ink, border: C.surface },
    outlineOnDark: {
      bg: "transparent",
      fg: C.onDark,
      border: "rgba(255,255,255,0.6)",
    },
    danger: { bg: "transparent", fg: C.E, border: C.E },
  };
  const t = tones[tone] || tones.solid;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        accessibilityLabel || (typeof children === "string" ? children : undefined)
      }
      accessibilityState={{ disabled: !!disabled }}
      onPress={disabled ? undefined : onPress}
      hitSlop={small ? { top: 4, bottom: 4, left: 4, right: 4 } : undefined}
      style={({ pressed }) => ({
        backgroundColor: t.bg,
        borderColor: t.border,
        borderWidth: 1,
        borderRadius: 12,
        minHeight: 44,
        justifyContent: "center",
        paddingVertical: small ? 10 : 14,
        paddingHorizontal: small ? 14 : 22,
        alignSelf: full ? "stretch" : "flex-start",
        alignItems: "center",
        opacity: disabled ? 0.35 : pressed ? 0.75 : 1,
      })}
    >
      <Text
        style={{
          fontFamily: SANS,
          fontSize: small ? 13.5 : 15,
          fontWeight: "600",
          color: t.fg,
          letterSpacing: -0.2,
        }}
      >
        {children}
      </Text>
    </Pressable>
  );
}

export function Field({ value, onChangeText, placeholder, rows = 5, dark, autoFocus }) {
  return (
    <TextInput
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor={dark ? C.onDarkPlaceholder : C.placeholder}
      multiline
      autoFocus={autoFocus}
      textAlignVertical="top"
      style={{
        minHeight: rows * 25,
        fontFamily: SANS,
        fontSize: 17,
        lineHeight: 24,
        color: dark ? C.onDark : C.ink,
        backgroundColor: dark ? "rgba(255,255,255,0.06)" : C.surface,
        borderWidth: 1,
        borderColor: dark ? "rgba(237,241,236,0.28)" : C.line,
        borderRadius: 12,
        padding: 14,
      }}
    />
  );
}

export function SingleLineField({
  value,
  onChangeText,
  placeholder,
  secureTextEntry,
  autoCapitalize = "none",
  autoCorrect = false,
  keyboardType = "default",
  maxLength,
  accessibilityLabel,
  autoComplete,
  textContentType,
  onSubmitEditing,
  returnKeyType,
}) {
  return (
    <TextInput
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor={C.placeholder}
      secureTextEntry={secureTextEntry}
      autoComplete={autoComplete}
      textContentType={textContentType}
      onSubmitEditing={onSubmitEditing}
      returnKeyType={returnKeyType}
      autoCapitalize={autoCapitalize}
      autoCorrect={autoCorrect}
      keyboardType={keyboardType}
      maxLength={maxLength}
      accessibilityLabel={accessibilityLabel || placeholder}
      style={{
        minHeight: 46,
        fontFamily: SANS,
        fontSize: 16,
        paddingVertical: 11,
        paddingHorizontal: 14,
        borderWidth: 1,
        borderColor: C.line,
        backgroundColor: C.surface,
        color: C.ink,
        borderRadius: 12,
      }}
    />
  );
}

/* The signature element: a three-segment rail that fills as the turn moves T → E → A */
export function SteepRail({ phase, progress }) {
  const order = ["T", "E", "A"];
  return (
    <View style={{ width: 34 }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {order.map((k) => {
        const active = phase === k;
        const done = order.indexOf(phase) > order.indexOf(k);
        const fill = active ? Math.min(1, progress) : done ? 1 : 0;
        return (
          <View
            key={k}
            style={{
              height: 62,
              marginBottom: 4,
              backgroundColor: "rgba(0,0,0,0.05)",
              borderWidth: 1,
              borderColor: active ? PHASE[k].color : "transparent",
              overflow: "hidden",
              justifyContent: "center",
              alignItems: "center",
            }}
          >
            <View
              style={{
                position: "absolute",
                left: 0,
                right: 0,
                bottom: 0,
                height: `${fill * 100}%`,
                backgroundColor: PHASE[k].color,
                opacity: done ? 0.32 : 0.85,
              }}
            />
            <Text
              style={{
                fontFamily: MONO,
                fontSize: 13,
                fontWeight: "700",
                color: fill > 0.45 ? "#fff" : PHASE[k].color,
              }}
            >
              {k}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

export function FeelingPicker({ selected, onToggle }) {
  return (
    <View>
      {FEELINGS.map((g) => (
        <View key={g.group} style={{ marginBottom: 16 }}>
          <Eyebrow color={g.color}>{g.group}</Eyebrow>
          <View style={{ flexDirection: "row", flexWrap: "wrap", marginTop: 8 }}>
            {g.words.map((w) => {
              const on = selected.includes(w);
              return (
                <Pressable
                  key={w}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                  accessibilityLabel={w}
                  onPress={() => onToggle(w)}
                  style={({ pressed }) => ({
                    backgroundColor: on ? g.color : C.surface,
                    borderWidth: 1,
                    borderColor: on ? g.color : C.line,
                    borderRadius: 999,
                    minHeight: 40,
                    justifyContent: "center",
                    paddingVertical: 8,
                    paddingHorizontal: 14,
                    marginRight: 6,
                    marginBottom: 8,
                    opacity: pressed ? 0.7 : 1,
                  })}
                >
                  <Text
                    style={{
                      fontFamily: SANS,
                      fontSize: 14.5,
                      color: on ? "#fff" : C.ink,
                    }}
                  >
                    {w}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      ))}
    </View>
  );
}

export function Divider({ style }) {
  return <View style={[{ height: 1, backgroundColor: C.line }, style]} />;
}
