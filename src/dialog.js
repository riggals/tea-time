import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from "react";
import { View, Text, Modal, Pressable, Platform, AccessibilityInfo } from "react-native";
import { C, SANS } from "./theme";

/**
 * Cross-platform themed dialog replacing React Native's Alert.alert (which is a
 * silent no-op with callbacks on react-native-web).
 *
 * Works identically on web, iOS, and Android:
 *   - Accessible modal role + WCAG AA contrast
 *   - >=44pt buttons
 *   - Keyboard Escape dismisses (triggers cancel button) on web
 *   - Queues chained dialogs cleanly (a button callback can open the next dialog)
 */

const DialogContext = createContext({ showDialog: () => {} });

let imperativeHandler = null;

/**
 * Drop-in replacement signature matching Alert.alert(title, message, buttons).
 */
export function showDialog(title, message = "", buttons) {
  if (imperativeHandler) {
    imperativeHandler(title, message, buttons);
    return;
  }
  // Safe fallback if ever invoked before provider mounts
  if (Platform.OS === "web" && typeof window !== "undefined") {
    const text = message ? `${title}\n\n${message}` : String(title || "");
    if (Array.isArray(buttons) && buttons.length > 1) {
      const okBtn = buttons.find((b) => b.style !== "cancel");
      const cancelBtn = buttons.find((b) => b.style === "cancel");
      if (window.confirm(text)) okBtn?.onPress?.();
      else cancelBtn?.onPress?.();
    } else {
      window.alert(text);
      buttons?.[0]?.onPress?.();
    }
  }
}

export function useDialog() {
  return useContext(DialogContext);
}

export function DialogProvider({ children }) {
  const [queue, setQueue] = useState([]);
  const [reduceMotion, setReduceMotion] = useState(false);
  const cancelBtnRef = useRef(null);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled()
      .then((v) => setReduceMotion(!!v))
      .catch(() => {});
  }, []);

  const enqueue = useCallback((title, message = "", buttons) => {
    const list =
      Array.isArray(buttons) && buttons.length
        ? buttons
        : [{ text: "OK", style: "default" }];
    setQueue((prev) => [
      ...prev,
      { id: `${Date.now()}-${Math.random()}`, title: String(title || ""), message: message ? String(message) : "", buttons: list },
    ]);
  }, []);

  useEffect(() => {
    imperativeHandler = enqueue;
    return () => {
      if (imperativeHandler === enqueue) imperativeHandler = null;
    };
  }, [enqueue]);

  const active = queue[0] || null;

  const choose = useCallback((btn) => {
    setQueue((prev) => prev.slice(1));
    if (btn && typeof btn.onPress === "function") {
      // Allow modal state to advance before running callbacks (so chained dialogs open cleanly).
      setTimeout(() => btn.onPress(), 0);
    }
  }, []);

  const dismiss = useCallback(() => {
    if (!active) return;
    const cancelBtn = active.buttons.find((b) => b.style === "cancel");
    if (cancelBtn) choose(cancelBtn);
    else if (active.buttons.length === 1) choose(active.buttons[0]);
  }, [active, choose]);

  cancelBtnRef.current = dismiss;

  // Web keyboard Escape handling
  useEffect(() => {
    if (!active || Platform.OS !== "web" || typeof window === "undefined") return undefined;
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        cancelBtnRef.current?.();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [active]);

  const stackVertically =
    active &&
    (active.buttons.length >= 3 ||
      active.buttons.some((b) => String(b.text || "").length > 18));

  return (
    <DialogContext.Provider value={{ showDialog: enqueue }}>
      {children}
      <Modal
        visible={!!active}
        transparent
        animationType={reduceMotion ? "none" : "fade"}
        onRequestClose={dismiss}
        statusBarTranslucent
      >
        <View
          accessibilityViewIsModal
          role={Platform.OS === "web" ? "dialog" : undefined}
          aria-modal={Platform.OS === "web" ? true : undefined}
          style={{
            flex: 1,
            backgroundColor: "rgba(20, 66, 64, 0.46)",
            justifyContent: "center",
            alignItems: "center",
            padding: 22,
          }}
        >
          <Pressable
            accessibilityLabel="Dismiss dialog"
            accessible={false}
            onPress={dismiss}
            style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }}
          />
          {active ? (
            <View
              style={{
                width: "100%",
                maxWidth: 420,
                backgroundColor: C.surface,
                borderWidth: 1,
                borderColor: C.line,
                borderRadius: 4,
                padding: 22,
                shadowColor: "#000",
                shadowOpacity: 0.16,
                shadowRadius: 16,
                shadowOffset: { width: 0, height: 6 },
                elevation: 8,
              }}
            >
              {active.title ? (
                <Text
                  accessibilityRole="header"
                  style={{
                    fontFamily: SANS,
                    fontSize: 19,
                    fontWeight: "700",
                    letterSpacing: -0.4,
                    color: C.steep,
                  }}
                >
                  {active.title}
                </Text>
              ) : null}
              {active.message ? (
                <Text
                  style={{
                    fontFamily: SANS,
                    fontSize: 15.5,
                    lineHeight: 22,
                    color: C.soft,
                    marginTop: 10,
                  }}
                >
                  {active.message}
                </Text>
              ) : null}

              <View
                style={{
                  flexDirection: stackVertically ? "column" : "row",
                  flexWrap: "wrap",
                  justifyContent: "flex-end",
                  marginTop: 20,
                  gap: 8,
                }}
              >
                {active.buttons.map((btn, i) => {
                  const isCancel = btn.style === "cancel";
                  const isDestructive = btn.style === "destructive";
                  const bg = isDestructive
                    ? C.E
                    : isCancel
                    ? "transparent"
                    : C.steep;
                  const border = isDestructive
                    ? C.E
                    : isCancel
                    ? C.line
                    : C.steep;
                  const fg = isCancel ? C.steep : "#FFFFFF";
                  return (
                    <Pressable
                      key={`${btn.text}-${i}`}
                      accessibilityRole="button"
                      accessibilityLabel={btn.text}
                      onPress={() => choose(btn)}
                      style={({ pressed }) => ({
                        minHeight: 44,
                        minWidth: stackVertically ? "100%" : 84,
                        paddingVertical: 10,
                        paddingHorizontal: 16,
                        backgroundColor: bg,
                        borderWidth: 1,
                        borderColor: border,
                        borderRadius: 2,
                        alignItems: "center",
                        justifyContent: "center",
                        opacity: pressed ? 0.78 : 1,
                      })}
                    >
                      <Text
                        style={{
                          fontFamily: SANS,
                          fontSize: 14.5,
                          fontWeight: isCancel ? "500" : "600",
                          color: fg,
                        }}
                      >
                        {btn.text}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ) : null}
        </View>
      </Modal>
    </DialogContext.Provider>
  );
}
