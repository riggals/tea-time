import React, { useState } from "react";
import { View, Text, Modal, ScrollView, KeyboardAvoidingView, Platform } from "react-native";
import { C, SANS } from "../theme";
import { Body, Btn, Eyebrow } from "../ui";
import { SingleLineField } from "../ui";
import {
  validateNewPassword,
  liveConfirmError,
  describeUpdatePasswordError,
  MSG_LINK_EXPIRED,
  PASSPHRASE_NOTE,
} from "../sync/passwordAuth";

/**
 * Full-screen "Set new password" card shown when the user arrives from a
 * Supabase password-reset email link (recovery mode), from any screen.
 *
 * recovery = { status: "ready" | "error" | "done", message?: string }
 *
 * This updates the ACCOUNT LOGIN password only; the separate end-to-end
 * encryption passphrase for a shared space is untouched.
 */
export default function PasswordRecoveryOverlay({ recovery, onSubmit, onCancel, onRequestNewLink, onDone }) {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  if (!recovery) return null;
  const liveError = liveConfirmError(password, confirm);

  const submit = async () => {
    const check = validateNewPassword(password, confirm);
    if (!check.ok) {
      setError(check.error);
      return;
    }
    setError(null);
    setBusy(true);
    try {
      await onSubmit(password);
      setPassword("");
      setConfirm("");
    } catch (e) {
      setError(describeUpdatePasswordError(e));
    } finally {
      setBusy(false);
    }
  };

  const note = (
    <View
      style={{
        backgroundColor: C.calm,
        borderWidth: 1,
        borderColor: C.line,
        borderRadius: 12,
        padding: 12,
        marginTop: 16,
      }}
    >
      <Body size={13.5}>{PASSPHRASE_NOTE}</Body>
    </View>
  );

  let content;
  if (recovery.status === "done") {
    content = (
      <>
        <Eyebrow>Account</Eyebrow>
        <Text
          accessibilityRole="header"
          style={{ fontFamily: SANS, fontSize: 24, fontWeight: "700", color: C.ink, marginTop: 8 }}
        >
          Password updated
        </Text>
        <View
          accessibilityLiveRegion="polite"
          style={{ backgroundColor: C.seafoam, borderRadius: 12, padding: 12, marginTop: 14 }}
        >
          <Body size={15} color={C.ink}>
            Your password has been updated. You're signed in.
          </Body>
        </View>
        {note}
        <View style={{ marginTop: 18 }}>
          <Btn onPress={onDone}>Continue to TEA Time</Btn>
        </View>
      </>
    );
  } else if (recovery.status === "error") {
    content = (
      <>
        <Eyebrow>Account</Eyebrow>
        <Text
          accessibilityRole="header"
          style={{ fontFamily: SANS, fontSize: 24, fontWeight: "700", color: C.ink, marginTop: 8 }}
        >
          Reset link problem
        </Text>
        <View
          accessibilityRole="alert"
          style={{ backgroundColor: C.warnBg, borderRadius: 12, padding: 12, marginTop: 14 }}
        >
          <Body size={15} color={C.ink}>
            {recovery.message || MSG_LINK_EXPIRED}
          </Body>
        </View>
        <View style={{ flexDirection: "row", flexWrap: "wrap", marginTop: 18 }}>
          <View style={{ marginRight: 8, marginBottom: 8 }}>
            <Btn onPress={onRequestNewLink}>Request a new reset link</Btn>
          </View>
          <View style={{ marginBottom: 8 }}>
            <Btn tone="ghost" onPress={onCancel}>
              Cancel
            </Btn>
          </View>
        </View>
      </>
    );
  } else {
    content = (
      <>
        <Eyebrow>Account</Eyebrow>
        <Text
          accessibilityRole="header"
          style={{ fontFamily: SANS, fontSize: 24, fontWeight: "700", color: C.ink, marginTop: 8 }}
        >
          Set new password
        </Text>
        <Body size={14.5} style={{ marginTop: 8, marginBottom: 16 }}>
          Choose a new login password for your TEA Time account (at least 6 characters).
        </Body>

        <Text style={{ fontFamily: SANS, fontSize: 13.5, fontWeight: "600", color: C.ink, marginBottom: 6 }}>
          New password
        </Text>
        <SingleLineField
          value={password}
          onChangeText={(v) => {
            setPassword(v);
            if (error) setError(null);
          }}
          placeholder="New password (6+ characters)"
          accessibilityLabel="New password"
          secureTextEntry
          autoComplete="new-password"
          textContentType="newPassword"
        />
        <View style={{ height: 14 }} />
        <Text style={{ fontFamily: SANS, fontSize: 13.5, fontWeight: "600", color: C.ink, marginBottom: 6 }}>
          Confirm new password
        </Text>
        <SingleLineField
          value={confirm}
          onChangeText={(v) => {
            setConfirm(v);
            if (error) setError(null);
          }}
          placeholder="Re-enter new password"
          accessibilityLabel="Confirm new password"
          secureTextEntry
          autoComplete="new-password"
          textContentType="newPassword"
          onSubmitEditing={submit}
        />
        {error || liveError ? (
          <Text
            accessibilityRole="alert"
            accessibilityLiveRegion="polite"
            style={{ fontFamily: SANS, fontSize: 13.5, color: C.E, marginTop: 6 }}
          >
            {error || liveError}
          </Text>
        ) : null}

        {note}

        <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", marginTop: 18 }}>
          <View style={{ marginRight: 8, marginBottom: 8 }}>
            <Btn disabled={busy || (!!confirm && password !== confirm)} onPress={submit}>
              Save new password
            </Btn>
          </View>
          <View style={{ marginBottom: 8 }}>
            <Btn tone="ghost" disabled={busy} onPress={onCancel}>
              Cancel
            </Btn>
          </View>
        </View>
      </>
    );
  }

  return (
    <Modal visible transparent={false} animationType="fade" onRequestClose={recovery.status === "done" ? onDone : onCancel}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1, backgroundColor: C.porcelain }}
      >
        <ScrollView
          contentContainerStyle={{ flexGrow: 1, justifyContent: "center", padding: 20 }}
          keyboardShouldPersistTaps="handled"
        >
          <View
            style={{
              width: "100%",
              maxWidth: 460,
              alignSelf: "center",
              backgroundColor: C.surface,
              borderWidth: 1,
              borderColor: C.line,
              borderRadius: 18,
              padding: 22,
            }}
          >
            {content}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}
