import React, { useState, useEffect } from "react";
import { View, Text, TextInput, Pressable, Linking, Image, Switch, Platform } from "react-native";
import { showDialog } from "../dialog";
import { C, MONO, SANS } from "../theme";
import { Eyebrow, Display, Body, Btn, Divider, SingleLineField } from "../ui";
import { KINDS, kindById, pairLabel } from "../relationships";
import { glazeById } from "../cups";
import { sessionsFor, soloNotesFor } from "../storage";
import {
  validateSignUp,
  liveConfirmError,
  validateResetEmail,
  getAuthRedirectTo,
  describeResetRequestError,
  MSG_RESET_SENT,
  PASSPHRASE_NOTE,
} from "../sync/passwordAuth";

// TODO: Host PRIVACY.md at a public URL and replace this placeholder before App Store submission.
const PRIVACY_URL = "https://YOUR-DOMAIN.example/tea-time/privacy";
const IS_PLACEHOLDER_URL = PRIVACY_URL.includes("YOUR-DOMAIN.example");

const STATUS_LABELS = {
  unconfigured: { label: "LOCAL ONLY", color: C.soft },
  signed_out: { label: "NOT SIGNED IN", color: C.soft },
  paired: { label: "PAIRED", color: C.T },
  syncing: { label: "SYNCING…", color: C.T },
  synced: { label: "SYNCED", color: C.A },
  offline: { label: "OFFLINE", color: C.warn },
  error: { label: "SYNC ERROR", color: C.E },
};

function InlineError({ text }) {
  return (
    <Text
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      style={{ fontFamily: SANS, fontSize: 13.5, color: C.E, marginTop: 6 }}
    >
      {text}
    </Text>
  );
}

function PasswordResetRequest({ email, setEmail, busy, error, sent, onSend, onBack }) {
  return (
    <View>
      <Text style={{ fontFamily: SANS, fontSize: 17, fontWeight: "600", color: C.ink, marginBottom: 6 }}>
        Reset your password
      </Text>
      <Body size={14.5} style={{ marginBottom: 12 }}>
        Enter the email for your account and we'll send a link to choose a new password.
      </Body>
      {sent ? (
        <View
          accessibilityLiveRegion="polite"
          style={{
            backgroundColor: C.seafoam,
            borderRadius: 12,
            padding: 12,
            marginBottom: 12,
          }}
        >
          <Body size={14.5} color={C.ink}>
            {MSG_RESET_SENT}
          </Body>
        </View>
      ) : (
        <>
          <SingleLineField
            value={email}
            onChangeText={setEmail}
            placeholder="Email address"
            keyboardType="email-address"
            autoComplete="email"
            textContentType="emailAddress"
            onSubmitEditing={onSend}
          />
          {error ? <InlineError text={error} /> : null}
          <View style={{ marginTop: 12 }}>
            <Btn small disabled={busy} onPress={onSend}>
              Send reset link
            </Btn>
          </View>
        </>
      )}
      <View
        style={{
          backgroundColor: C.calm,
          borderWidth: 1,
          borderColor: C.line,
          borderRadius: 12,
          padding: 12,
          marginTop: 12,
        }}
      >
        <Body size={13.5}>{PASSPHRASE_NOTE}</Body>
      </View>
      <View style={{ marginTop: 8 }}>
        <Btn small tone="ghost" onPress={onBack}>
          Back to sign in
        </Btn>
      </View>
    </View>
  );
}

function KindPicker({ value, onChange }) {
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
      {KINDS.map((k) => {
        const on = value === k.id;
        return (
          <Pressable
            key={k.id}
            accessibilityRole="radio"
            accessibilityState={{ selected: on }}
            onPress={() => onChange(k.id)}
            style={{
              minHeight: 44,
              justifyContent: "center",
              paddingVertical: 9,
              paddingHorizontal: 14,
              marginRight: 6,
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
              {k.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function NameField({ label, value, onChangeText }) {
  return (
    <View style={{ marginBottom: 14 }}>
      <Eyebrow>{label}</Eyebrow>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder="Name"
        placeholderTextColor={C.placeholder}
        autoCapitalize="words"
        style={{
          marginTop: 8,
          minHeight: 48,
          fontFamily: SANS,
          fontSize: 18,
          paddingVertical: 12,
          paddingHorizontal: 14,
          borderWidth: 1,
          borderColor: C.line,
          backgroundColor: C.surface,
          color: C.ink,
          borderRadius: 12,
        }}
      />
    </View>
  );
}

export default function People({
  pairs,
  activeId,
  sessions,
  soloNotes = [],
  onSave,
  onAdd,
  onSelect,
  onRemove,
  onWipe,
  onExportBackup,
  onImportBackup,
  appLockEnabled,
  appLockAvailable,
  appLockSupported = true,
  onToggleAppLock,
  syncInfo,
  syncActions,
  version,
  go,
  resetRequestKey = 0,
}) {
  const [editing, setEditing] = useState(null); // pair id, or "new"
  const [draft, setDraft] = useState(null);

  // Sync UI local form state
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authMode, setAuthMode] = useState("signin"); // "signin" | "signup" | "reset"
  const [confirmPassword, setConfirmPassword] = useState("");
  const [authError, setAuthError] = useState(null); // inline feedback for sign-up / reset
  const [resetSent, setResetSent] = useState(false);
  const [passphrase, setPassphrase] = useState("");
  const [joinCodeInput, setJoinCodeInput] = useState("");
  const [syncPanel, setSyncPanel] = useState(null); // null | "create" | "join"
  const [busy, setBusy] = useState(false);

  // "Request a new reset link" from the recovery overlay opens the reset view here.
  useEffect(() => {
    if (resetRequestKey > 0) {
      setAuthMode("reset");
      setResetSent(false);
      setAuthError(null);
    }
  }, [resetRequestKey]);

  const activePair = pairs.find((p) => p.id === activeId) || pairs[0];
  const st = STATUS_LABELS[syncInfo?.state] || STATUS_LABELS.unconfigured;

  const startEdit = (pair) => {
    setEditing(pair.id);
    setDraft({ ...pair, names: { ...pair.names } });
  };

  const startNew = () => {
    setEditing("new");
    setDraft({ kind: "partner", names: { a: "", b: "" } });
  };

  const commit = () => {
    if (!draft.names.a.trim()) {
      showDialog("Add a name", "At least the first name is needed so turns can be labelled.");
      return;
    }
    if (editing === "new") onAdd(draft);
    else onSave(editing, draft);
    setEditing(null);
    setDraft(null);
  };

  const confirmRemove = (pair) =>
    showDialog(
      `Remove ${pairLabel(pair)}?`,
      "Every conversation saved with them is removed from this phone. This can't be undone.",
      [
        { text: "Keep", style: "cancel" },
        { text: "Remove", style: "destructive", onPress: () => onRemove(pair.id) },
      ]
    );

  const confirmWipe = () =>
    showDialog(
      "Delete everything?",
      syncInfo?.user
        ? "Erases all local relationships, conversations, solo notes, and drafts — AND deletes your sync account and any shared spaces where you are the last member. If someone else still belongs to a shared space, their encrypted copy stays intact."
        : "Every relationship, conversation, solo note, and promise is erased from this phone. This can't be undone.",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Delete all", style: "destructive", onPress: onWipe },
      ]
    );

  const runSyncAction = async (fn) => {
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      showDialog("Sync", e?.message || "Something went wrong. Try again.");
    } finally {
      setBusy(false);
    }
  };

  const switchAuthMode = (mode) => {
    setAuthMode(mode);
    setConfirmPassword("");
    setAuthError(null);
    setResetSent(false);
  };

  const confirmLiveError = authMode === "signup" ? liveConfirmError(password, confirmPassword) : null;

  const handleAuth = () => {
    if (authMode === "signup") {
      // Account creation requires the password to be entered twice and matched.
      const check = validateSignUp({ email, password, confirm: confirmPassword });
      if (!check.ok) {
        if (check.field === "email" || check.field === "password") {
          setAuthError(null);
          showDialog("Check details", check.error);
        } else {
          setAuthError(check.error);
        }
        return;
      }
    } else if (!email.trim() || password.length < 6) {
      showDialog("Check details", "Enter a valid email and a password of at least 6 characters.");
      return;
    }
    setAuthError(null);
    runSyncAction(async () => {
      if (authMode === "signup") {
        await syncActions.signUp(email, password);
        showDialog(
          "Account created",
          "If email confirmation is enabled on your Supabase project, check your inbox before signing in."
        );
      } else {
        await syncActions.signIn(email, password);
      }
      setPassword("");
      setConfirmPassword("");
    });
  };

  const handleSendReset = () => {
    const check = validateResetEmail(email);
    if (!check.ok) {
      setAuthError(check.error);
      return;
    }
    setAuthError(null);
    setBusy(true);
    (async () => {
      try {
        await syncActions.requestPasswordReset(check.email, getAuthRedirectTo());
        setResetSent(true);
      } catch (e) {
        setAuthError(describeResetRequestError(e));
      } finally {
        setBusy(false);
      }
    })();
  };

  const handleCreateSpace = () => {
    if (passphrase.trim().length < 8) {
      showDialog("Longer passphrase needed", "Choose at least 8 characters (a 4-word phrase works well).");
      return;
    }
    runSyncAction(async () => {
      const res = await syncActions.createSpace(activePair, passphrase);
      setPassphrase("");
      setSyncPanel(null);
      showDialog(
        "Pairing code ready",
        `Share this code with your other person (expires in 24 hours, single-use):\n\n${res.joinCode}\n\nAlso share your passphrase in person. If both of you lose the passphrase, nobody can decrypt synced history.`
      );
    });
  };

  const handleJoinSpace = () => {
    if (joinCodeInput.replace(/[^a-zA-Z0-9]/g, "").length !== 6) {
      showDialog("Check pairing code", "Enter the 6-character code from the other phone.");
      return;
    }
    if (passphrase.trim().length < 8) {
      showDialog("Passphrase required", "Enter the shared passphrase (at least 8 characters).");
      return;
    }
    runSyncAction(async () => {
      await syncActions.joinSpace(activePair.id, joinCodeInput, passphrase);
      setPassphrase("");
      setJoinCodeInput("");
      setSyncPanel(null);
      showDialog("Paired", "Both phones now share an end-to-end encrypted space.");
    });
  };

  const openPrivacy = () => {
    if (IS_PLACEHOLDER_URL) {
      showDialog(
        "Privacy policy URL not hosted yet",
        "See PRIVACY.md in the project folder. Host it at a public URL and update PRIVACY_URL in src/screens/People.js before submitting to the App Store."
      );
      return;
    }
    Linking.openURL(PRIVACY_URL).catch(() =>
      showDialog("Could not open link", PRIVACY_URL)
    );
  };

  /* ---------- editor ---------- */
  if (editing)
    return (
      <View style={{ paddingTop: 32 }}>
        <Eyebrow>{editing === "new" ? "New" : "Edit"}</Eyebrow>
        <Display style={{ marginTop: 10 }}>
          {editing === "new" ? "Who are you TEA'ing with?" : "Edit this pairing"}
        </Display>

        <Body style={{ marginTop: 10, marginBottom: 20 }}>
          The practice is the same for everyone. The kind of relationship just changes which topics
          you're offered.
        </Body>

        <Eyebrow>Relationship</Eyebrow>
        <View style={{ height: 10 }} />
        <KindPicker value={draft.kind} onChange={(kind) => setDraft({ ...draft, kind })} />
        <Body size={14} style={{ marginTop: 6, marginBottom: 22 }}>
          {kindById(draft.kind).blurb}
        </Body>

        <NameField
          label="First to speak"
          value={draft.names.a}
          onChangeText={(v) => setDraft({ ...draft, names: { ...draft.names, a: v } })}
        />
        <NameField
          label="Second to speak"
          value={draft.names.b}
          onChangeText={(v) => setDraft({ ...draft, names: { ...draft.names, b: v } })}
        />

        <View style={{ flexDirection: "row", marginTop: 10 }}>
          <Btn onPress={commit}>{editing === "new" ? "Add" : "Save"}</Btn>
          <View style={{ marginLeft: 8 }}>
            <Btn
              tone="ghost"
              onPress={() => {
                setEditing(null);
                setDraft(null);
              }}
            >
              Cancel
            </Btn>
          </View>
        </View>
        <View style={{ height: 30 }} />
      </View>
    );

  /* ---------- list ---------- */
  return (
    <View style={{ paddingTop: 30 }}>
      <Eyebrow>People</Eyebrow>
      <Display style={{ marginTop: 10 }}>Who you TEA with.</Display>
      <Body style={{ marginTop: 10, marginBottom: 22 }}>
        TEA Time isn't only for marriages. Any relationship worth keeping needs somewhere to be
        heard properly — a partner, a sibling, a friend, someone you're raising a child with.
      </Body>

      {pairs.map((p) => {
        const on = p.id === activeId;
        const count = sessionsFor(sessions, p.id).length;
        const soloCount = soloNotesFor(soloNotes, p.id).length;
        return (
          <View
            key={p.id}
            style={{
              padding: 16,
              marginBottom: 10,
              backgroundColor: C.surface,
              borderWidth: 1,
              borderColor: on ? C.steep : C.line,
              borderLeftWidth: 3,
              borderLeftColor: on ? C.steep : C.line,
              borderRadius: 12,
            }}
          >
            <Pressable onPress={() => onSelect(p.id)} accessibilityRole="button">
              <View style={{ flexDirection: "row", alignItems: "center" }}>
                <Image
                  source={glazeById(p.cups?.a).img}
                  style={{ width: 40, height: 32, resizeMode: "contain" }}
                />
                <Image
                  source={glazeById(p.cups?.b).img}
                  style={{ width: 40, height: 32, resizeMode: "contain", marginLeft: 2 }}
                />
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text
                    style={{ fontFamily: SANS, fontSize: 17, fontWeight: "600", color: C.ink }}
                  >
                    {pairLabel(p)}
                  </Text>
                  <Text style={{ fontFamily: MONO, fontSize: 10.5, color: C.soft, marginTop: 3 }}>
                    {`${kindById(p.kind).label.toUpperCase()} · ${count} ${
                      count === 1 ? "CONVERSATION" : "CONVERSATIONS"
                    }${soloCount ? ` · ${soloCount} SOLO` : ""}`}
                  </Text>
                </View>
                {on ? (
                  <Text style={{ fontFamily: MONO, fontSize: 10.5, color: C.A, letterSpacing: 1 }}>
                    ACTIVE
                  </Text>
                ) : null}
              </View>
            </Pressable>

            <View style={{ flexDirection: "row", flexWrap: "wrap", marginTop: 12 }}>
              {!on && (
                <View style={{ marginRight: 8 }}>
                  <Btn small tone="quiet" onPress={() => onSelect(p.id)}>
                    Switch to
                  </Btn>
                </View>
              )}
              <View style={{ marginRight: 8 }}>
                <Btn small tone="ghost" onPress={() => startEdit(p)}>
                  Edit
                </Btn>
              </View>
              {pairs.length > 1 && (
                <Btn small tone="ghost" onPress={() => confirmRemove(p)}>
                  Remove
                </Btn>
              )}
            </View>
          </View>
        );
      })}

      <View style={{ marginTop: 6 }}>
        <Btn tone="quiet" onPress={startNew}>
          + Add someone
        </Btn>
      </View>

      {/* ---------- Encrypted Sync (Option C) ---------- */}
      <Divider style={{ marginTop: 32 }} />
      <View style={{ paddingTop: 22 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <Eyebrow>Encrypted sync</Eyebrow>
          <Text style={{ fontFamily: MONO, fontSize: 10.5, color: st.color, letterSpacing: 0.8 }}>
            {st.label}
          </Text>
        </View>

        {!syncInfo?.configured ? (
          <Body size={14.5} style={{ marginTop: 10 }}>
            Live sync isn't configured in this build yet, so everything stays safely local on this
            phone. When you're ready to enable end-to-end encrypted sync between two phones, follow
            supabase/SETUP-SYNC.md and add your Supabase env vars.
          </Body>
        ) : !syncInfo?.user ? (
          <View style={{ marginTop: 12 }}>
            <Body size={14.5} style={{ marginBottom: 12 }}>
              Optional email + password sync. All conversation text, promise text, and names are
              encrypted on your device before upload. Solo prep notes never sync.
              {Platform.OS === "web"
                ? " On web, your derived space key is kept in browser storage (IndexedDB with a non-extractable WebCrypto wrapping key when supported) rather than iOS Keychain."
                : ""}
            </Body>
            {authMode === "reset" ? (
              <PasswordResetRequest
                email={email}
                setEmail={(v) => {
                  setEmail(v);
                  if (authError) setAuthError(null);
                }}
                busy={busy}
                error={authError}
                sent={resetSent}
                onSend={handleSendReset}
                onBack={() => switchAuthMode("signin")}
              />
            ) : (
              <>
            <SingleLineField
              value={email}
              onChangeText={setEmail}
              placeholder="Email address"
              keyboardType="email-address"
              autoComplete="email"
              textContentType="emailAddress"
            />
            <View style={{ height: 10 }} />
            <SingleLineField
              value={password}
              onChangeText={setPassword}
              placeholder="Password (6+ characters)"
              secureTextEntry
              autoComplete={authMode === "signup" ? "new-password" : "current-password"}
              textContentType={authMode === "signup" ? "newPassword" : "password"}
            />
            {authMode === "signup" ? (
              <View style={{ marginTop: 10 }}>
                <Text
                  style={{
                    fontFamily: SANS,
                    fontSize: 13.5,
                    fontWeight: "600",
                    color: C.ink,
                    marginBottom: 6,
                  }}
                >
                  Confirm password
                </Text>
                <SingleLineField
                  value={confirmPassword}
                  onChangeText={(v) => {
                    setConfirmPassword(v);
                    if (authError) setAuthError(null);
                  }}
                  placeholder="Re-enter password"
                  accessibilityLabel="Confirm password"
                  secureTextEntry
                  autoComplete="new-password"
                  textContentType="newPassword"
                />
                {authError || confirmLiveError ? (
                  <InlineError text={authError || confirmLiveError} />
                ) : null}
              </View>
            ) : null}
            <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", marginTop: 12 }}>
              <View style={{ marginRight: 8, marginBottom: 6 }}>
                <Btn
                  small
                  disabled={
                    busy ||
                    (authMode === "signup" && !!confirmPassword && password !== confirmPassword)
                  }
                  onPress={handleAuth}
                >
                  {authMode === "signup" ? "Create account" : "Sign in"}
                </Btn>
              </View>
              <Btn
                small
                tone="ghost"
                onPress={() => switchAuthMode(authMode === "signup" ? "signin" : "signup")}
              >
                {authMode === "signup" ? "I already have an account" : "Create an account"}
              </Btn>
            </View>
            {authMode === "signin" ? (
              <Pressable
                onPress={() => switchAuthMode("reset")}
                accessibilityRole="button"
                accessibilityLabel="Forgot password?"
                style={{ minHeight: 44, justifyContent: "center", alignSelf: "flex-start", paddingRight: 12 }}
              >
                <Text
                  style={{ fontFamily: SANS, fontSize: 15, color: C.T, textDecorationLine: "underline" }}
                >
                  Forgot password?
                </Text>
              </Pressable>
            ) : null}
              </>
            )}
          </View>
        ) : !syncInfo?.link ? (
          <View style={{ marginTop: 12 }}>
            <Body size={14.5} style={{ marginBottom: 10 }}>
              {`Signed in as ${syncInfo.user.email}. Pair ${pairLabel(
                activePair
              )} with a second phone using a 6-character code and a shared passphrase.`}
            </Body>
            <Body size={13.5} color={C.warn} style={{ marginBottom: 14 }}>
              Warning: If both of you lose your shared passphrase, no one can recover your synced
              history — including us. Solo prep notes never leave this phone.
            </Body>

            {syncPanel === null && (
              <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
                <View style={{ marginRight: 8, marginBottom: 8 }}>
                  <Btn small onPress={() => setSyncPanel("create")}>
                    Create pairing code
                  </Btn>
                </View>
                <View style={{ marginBottom: 8 }}>
                  <Btn small tone="quiet" onPress={() => setSyncPanel("join")}>
                    Join with code
                  </Btn>
                </View>
              </View>
            )}

            {syncPanel === "create" && (
              <View style={{ marginTop: 4 }}>
                <SingleLineField
                  value={passphrase}
                  onChangeText={setPassphrase}
                  placeholder="Shared passphrase (8+ characters)"
                  secureTextEntry
                />
                <View style={{ flexDirection: "row", marginTop: 10 }}>
                  <View style={{ marginRight: 8 }}>
                    <Btn small disabled={busy} onPress={handleCreateSpace}>
                      Generate code
                    </Btn>
                  </View>
                  <Btn small tone="ghost" onPress={() => setSyncPanel(null)}>
                    Cancel
                  </Btn>
                </View>
              </View>
            )}

            {syncPanel === "join" && (
              <View style={{ marginTop: 4 }}>
                <SingleLineField
                  value={joinCodeInput}
                  onChangeText={setJoinCodeInput}
                  placeholder="6-character pairing code"
                  autoCapitalize="characters"
                  maxLength={6}
                />
                <View style={{ height: 10 }} />
                <SingleLineField
                  value={passphrase}
                  onChangeText={setPassphrase}
                  placeholder="Shared passphrase"
                  secureTextEntry
                />
                <View style={{ flexDirection: "row", marginTop: 10 }}>
                  <View style={{ marginRight: 8 }}>
                    <Btn small disabled={busy} onPress={handleJoinSpace}>
                      Pair this phone
                    </Btn>
                  </View>
                  <Btn small tone="ghost" onPress={() => setSyncPanel(null)}>
                    Cancel
                  </Btn>
                </View>
              </View>
            )}

            <View style={{ marginTop: 10 }}>
              <Btn small tone="ghost" onPress={() => runSyncAction(() => syncActions.signOut())}>
                Sign out
              </Btn>
            </View>
          </View>
        ) : (
          <View style={{ marginTop: 12 }}>
            <Body size={14.5}>
              {`${pairLabel(activePair)} is end-to-end encrypted and synced as ${
                syncInfo.user.email
              }.`}
            </Body>
            {Platform.OS === "web" ? (
              <Body size={13} style={{ marginTop: 4 }}>
                Encryption keys live in this browser's storage (not iOS Keychain). Unlinking or
                deleting all data removes them from the browser.
              </Body>
            ) : null}
            <Body size={13.5} style={{ marginTop: 4 }}>
              {syncInfo.link.lastSyncedAt
                ? `Last synced: ${new Date(syncInfo.link.lastSyncedAt).toLocaleString()}`
                : "Not synced yet."}
            </Body>
            {syncInfo.lastJoinCode ? (
              <View
                style={{
                  marginTop: 10,
                  padding: 12,
                  backgroundColor: C.surface,
                  borderWidth: 1,
                  borderColor: C.line,
                  borderRadius: 12,
                }}
              >
                <Eyebrow>Active pairing code (24h, single-use)</Eyebrow>
                <Text
                  selectable
                  style={{
                    fontFamily: MONO,
                    fontSize: 22,
                    letterSpacing: 4,
                    color: C.ink,
                    marginTop: 4,
                  }}
                >
                  {syncInfo.lastJoinCode}
                </Text>
              </View>
            ) : null}
            {syncInfo.error ? (
              <Body size={13.5} color={C.E} style={{ marginTop: 8 }}>
                {syncInfo.error}
              </Body>
            ) : null}
            <View style={{ flexDirection: "row", flexWrap: "wrap", marginTop: 12 }}>
              <View style={{ marginRight: 8, marginBottom: 8 }}>
                <Btn small disabled={busy} onPress={() => runSyncAction(() => syncActions.syncNow())}>
                  Sync now
                </Btn>
              </View>
              <View style={{ marginRight: 8, marginBottom: 8 }}>
                <Btn
                  small
                  tone="quiet"
                  disabled={busy}
                  onPress={() => runSyncAction(() => syncActions.rotateCode(activePair.id))}
                >
                  New pairing code
                </Btn>
              </View>
              <View style={{ marginBottom: 8 }}>
                <Btn
                  small
                  tone="ghost"
                  onPress={() =>
                    showDialog(
                      "Unlink this phone?",
                      "Stops syncing this relationship on this device. Your local records stay on this phone.",
                      [
                        { text: "Cancel", style: "cancel" },
                        {
                          text: "Unlink",
                          style: "destructive",
                          onPress: () => runSyncAction(() => syncActions.unlinkPair(activePair.id)),
                        },
                      ]
                    )
                  }
                >
                  Unlink
                </Btn>
              </View>
            </View>
          </View>
        )}
      </View>

      {/* ---------- Backup & Restore ---------- */}
      <Divider style={{ marginTop: 30 }} />
      <View style={{ paddingTop: 22 }}>
        <Eyebrow>Backup & restore</Eyebrow>
        <Body size={14.5} style={{ marginTop: 10, marginBottom: 14 }}>
          Export your relationships, conversations, and private solo notes as a JSON file, or
          restore from a previous backup. Exported backup files are unencrypted — store them
          somewhere private.
        </Body>
        <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
          <View style={{ marginRight: 8, marginBottom: 8 }}>
            <Btn small tone="quiet" onPress={onExportBackup}>
              Export JSON backup
            </Btn>
          </View>
          <View style={{ marginBottom: 8 }}>
            <Btn small tone="quiet" onPress={onImportBackup}>
              Import JSON backup
            </Btn>
          </View>
        </View>
      </View>

      {/* ---------- Privacy & App Lock ---------- */}
      <Divider style={{ marginTop: 30 }} />
      <View style={{ paddingTop: 22 }}>
        <Eyebrow>Privacy & safety</Eyebrow>

        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            paddingVertical: 14,
            marginTop: 8,
            marginBottom: 10,
            borderBottomWidth: 1,
            borderBottomColor: C.line,
          }}
        >
          <View style={{ flex: 1, paddingRight: 12 }}>
            <Text style={{ fontFamily: SANS, fontSize: 15.5, fontWeight: "600", color: C.ink }}>
              Require Face ID / passcode
            </Text>
            <Body size={13.5} style={{ marginTop: 2 }}>
              {!appLockSupported
                ? "App Lock requires the native iPhone app."
                : appLockAvailable
                ? "Lock TEA Time whenever you open or return to it."
                : "Set up Face ID, Touch ID, or a passcode in device settings to enable this."}
            </Body>
          </View>
          <Switch
            value={!!appLockEnabled}
            disabled={!appLockSupported || (!appLockAvailable && !appLockEnabled)}
            onValueChange={onToggleAppLock}
            trackColor={{ false: C.line, true: C.steep }}
            accessibilityLabel="Require Face ID or passcode to open TEA Time"
          />
        </View>

        <Body style={{ marginTop: 6, marginBottom: 14 }}>
          {syncInfo?.link
            ? "Your synced history is encrypted on this phone before upload. Solo prep notes never leave this device."
            : "Everything you write stays on this phone unless you export a backup, send a recap, or enable encrypted sync."}
        </Body>

        <Pressable
          onPress={openPrivacy}
          accessibilityRole="link"
          style={{ minHeight: 44, justifyContent: "center", alignSelf: "flex-start" }}
        >
          <Text
            style={{ fontFamily: SANS, fontSize: 15, color: C.T, textDecorationLine: "underline" }}
          >
            {IS_PLACEHOLDER_URL ? "Privacy policy (URL pending)" : "Read the privacy policy"}
          </Text>
        </Pressable>

        {go ? (
          <View style={{ marginTop: 6, marginBottom: 14 }}>
            <Btn tone="ghost" small onPress={() => go("why")}>
              Why this exists & support resources
            </Btn>
          </View>
        ) : null}

        <Btn tone="danger" onPress={confirmWipe}>
          Delete all my data
        </Btn>
      </View>

      <Body size={12.5} style={{ marginTop: 28 }}>
        {`TEA Time ${version}`}
      </Body>
      <Body size={12.5} style={{ marginTop: 8, marginBottom: 24 }}>
        A conversation structure, not therapy. None of it applies to a relationship where someone is
        being harmed — effort is not the answer to abuse. If you feel unsafe, tap "Why this exists &
        support resources" above.
      </Body>
    </View>
  );
}
