import React, { useEffect } from "react";
import { View, Text, Modal, Pressable, ScrollView, Platform, KeyboardAvoidingView } from "react-native";
import { C, MONO, SANS } from "../theme";

/**
 * Shared Sunlit Morning bottom-sheet modal used by T/E/A explorers and Manual Quick-Log.
 * Mirrors ShareRecapSheet styling: crisp header, 44pt close button, backdrop & Escape dismiss,
 * centered maxWidth on desktop, scrollable body, optional sticky footer.
 */
export default function ExplorerSheet({
  visible,
  eyebrow,
  eyebrowColor = C.ink,
  title,
  subtitle,
  onClose,
  footer = null,
  maxWidth = 560,
  children,
}) {
  useEffect(() => {
    if (!visible || Platform.OS !== "web" || typeof window === "undefined") return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [visible, onClose]);

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: "rgba(25, 36, 33, 0.44)",
            justifyContent: "flex-end",
            alignItems: "center",
          }}
        >
          {/* backdrop dismiss target */}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close dialog"
            onPress={onClose}
            style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }}
          />

          <View
            accessibilityViewIsModal
            style={{
              width: "100%",
              maxWidth,
              maxHeight: "93%",
              backgroundColor: C.porcelain,
              borderTopLeftRadius: 20,
              borderTopRightRadius: 20,
              borderWidth: 1,
              borderBottomWidth: 0,
              borderColor: C.line,
              paddingTop: 10,
              paddingHorizontal: 18,
              paddingBottom: Platform.OS === "ios" ? 28 : 16,
              shadowColor: "#000",
              shadowOpacity: 0.2,
              shadowRadius: 20,
              shadowOffset: { width: 0, height: -4 },
              elevation: 16,
            }}
          >
            {/* drag handle */}
            <View style={{ alignItems: "center", marginBottom: 8 }}>
              <View style={{ width: 40, height: 4, borderRadius: 2, backgroundColor: C.line }} />
            </View>

            {/* header */}
            <View style={{ flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between" }}>
              <View style={{ flex: 1, paddingRight: 8 }}>
                {eyebrow ? (
                  <Text
                    style={{
                      fontFamily: MONO,
                      fontSize: 10.5,
                      fontWeight: "700",
                      letterSpacing: 1.6,
                      color: eyebrowColor,
                      marginBottom: 4,
                    }}
                  >
                    {String(eyebrow).toUpperCase()}
                  </Text>
                ) : null}
                <Text
                  accessibilityRole="header"
                  style={{
                    fontFamily: SANS,
                    fontSize: 22,
                    fontWeight: "700",
                    letterSpacing: -0.5,
                    lineHeight: 27,
                    color: C.ink,
                  }}
                >
                  {title}
                </Text>
                {subtitle ? (
                  <Text
                    style={{
                      fontFamily: SANS,
                      fontSize: 14,
                      lineHeight: 20,
                      color: C.soft,
                      marginTop: 5,
                    }}
                  >
                    {subtitle}
                  </Text>
                ) : null}
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close"
                onPress={onClose}
                style={({ pressed }) => ({
                  minWidth: 44,
                  minHeight: 44,
                  borderRadius: 22,
                  alignItems: "center",
                  justifyContent: "center",
                  marginTop: -4,
                  marginRight: -6,
                  opacity: pressed ? 0.6 : 1,
                })}
              >
                <Text style={{ fontFamily: SANS, fontSize: 26, color: C.soft, lineHeight: 28 }}>×</Text>
              </Pressable>
            </View>

            {/* scrollable body */}
            <ScrollView
              style={{ marginTop: 12, flexGrow: 0, flexShrink: 1 }}
              contentContainerStyle={{ paddingBottom: 12 }}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator
            >
              {children}
            </ScrollView>

            {/* optional sticky footer */}
            {footer ? (
              <View
                style={{
                  borderTopWidth: 1,
                  borderTopColor: C.line,
                  paddingTop: 12,
                  marginTop: 4,
                }}
              >
                {footer}
              </View>
            ) : null}
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
