import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  AppState,
  AccessibilityInfo,
  Image,
} from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { DialogProvider, showDialog } from "./src/dialog";
import { exportJsonBackup, pickJsonBackup } from "./src/platform/backup";
import { shareText } from "./src/platform/share";
import { getAppLockCapability, authenticateAppLock } from "./src/platform/appLock";
import { registerServiceWorker } from "./src/platform/registerSw";

import { C, MONO, SANS } from "./src/theme";
import {
  loadAll,
  saveAll,
  wipeAll,
  loadDraft,
  saveDraft,
  clearDraft,
  loadPrefs,
  savePrefs,
  loadOutbox,
  saveOutbox,
  getCorruptBackup,
  sessionsFor,
  soloNotesFor,
  newPair,
} from "./src/storage";
import {
  activePairs,
  sharedSessions,
  draftFromSolo,
  prepareExportData,
  validateBackup,
  mergeBackupData,
  isSoloSession,
} from "./src/domain";
import { justFinishedCup, glazeUnlockedAt } from "./src/cups";
import { isSyncConfigured } from "./src/sync/config";
import { getSupabaseClient } from "./src/sync/supabaseClient";
import { createSupabaseTransport } from "./src/sync/transport";
import { createSecureKeyStore } from "./src/sync/keyStore";
import { createSyncEngine } from "./src/sync/engine";

import Home from "./src/screens/Home";
import Session from "./src/screens/Session";
import People from "./src/screens/People";
import Why from "./src/screens/Why";
import Shelf from "./src/screens/Shelf";
import { HistoryScreen, DetailScreen, PatternsScreen } from "./src/screens/Records";
import { Btn, Display, Body, Eyebrow } from "./src/ui";
import PasswordRecoveryOverlay from "./src/components/PasswordRecoveryOverlay";
import TopicsExplorerSheet from "./src/components/TopicsExplorerSheet";
import EmotionWheelSheet from "./src/components/EmotionWheelSheet";
import ActionsExplorerSheet from "./src/components/ActionsExplorerSheet";
import ManualLogSheet from "./src/components/ManualLogSheet";
import {
  parseAuthCallbackUrl,
  resolveRecoveryCallback,
  stripAuthParamsFromUrl,
} from "./src/sync/passwordAuth";

const VERSION = "1.0.0";

const TABS = [
  ["home", "Today"],
  ["history", "Log"],
  ["patterns", "Patterns"],
  ["people", "People"],
];

const keyStore = createSecureKeyStore();
const syncConfigured = isSyncConfigured();
const supabaseClient = getSupabaseClient();
const transport = supabaseClient ? createSupabaseTransport(supabaseClient) : null;

function AppInner() {
  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState(null);
  const [saveError, setSaveError] = useState(null);
  const [reduceMotion, setReduceMotion] = useState(false);

  const [pairs, setPairs] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [allSessions, setAllSessions] = useState([]);
  const [allSoloNotes, setAllSoloNotes] = useState([]);
  const [draft, setDraft] = useState(null);
  const [sessionInitialDraft, setSessionInitialDraft] = useState(null);

  const [screen, setScreen] = useState("home");
  const [detail, setDetail] = useState(null);
  const [cupMoment, setCupMoment] = useState(null);

  // Optional local app lock
  const [appLockEnabled, setAppLockEnabled] = useState(false);
  const [appLockAvailable, setAppLockAvailable] = useState(false);
  const [appLockSupported, setAppLockSupported] = useState(true);
  const [locked, setLocked] = useState(false);

  // Sync status state
  const [syncState, setSyncState] = useState(syncConfigured ? "signed_out" : "unconfigured");
  const [syncError, setSyncError] = useState(null);
  const [syncUser, setSyncUser] = useState(null);
  const [syncLink, setSyncLink] = useState(null);
  const [lastJoinCode, setLastJoinCode] = useState(null);

  // Password recovery (from a Supabase reset email link). null | {status: "ready"|"error"|"done", message?}
  const [recovery, setRecovery] = useState(null);
  const [peopleResetRequest, setPeopleResetRequest] = useState(0);

  // T / E / A explorer sheets & Manual Quick-Log sheet
  const [topicsOpen, setTopicsOpen] = useState(false);
  const [wheelOpen, setWheelOpen] = useState(false);
  const [wheelReturnToManual, setWheelReturnToManual] = useState(false);
  const [wheelTargetSide, setWheelTargetSide] = useState("a");
  const [wheelInitial, setWheelInitial] = useState([]);
  const [actionsOpen, setActionsOpen] = useState(false);
  const [manualOpen, setManualOpen] = useState(false);
  const [manualPrefill, setManualPrefill] = useState(null);
  const [manualExternalEmotions, setManualExternalEmotions] = useState(null);

  const scroller = useRef(null);
  const engineRef = useRef(null);
  const latestDataRef = useRef({ activeId: null, pairs: [], sessions: [], soloNotes: [] });

  useEffect(() => {
    latestDataRef.current = { activeId, pairs, sessions: allSessions, soloNotes: allSoloNotes };
  }, [activeId, pairs, allSessions, allSoloNotes]);

  // Detect a password-recovery link on web. The client keeps detectSessionInUrl
  // off, so we read the URL ourselves (works for implicit #...type=recovery and
  // PKCE ?code=...), then also listen for PASSWORD_RECOVERY as a safety net.
  useEffect(() => {
    if (Platform.OS !== "web" || typeof window === "undefined") return undefined;
    let cancelled = false;
    let sub = null;
    const parsed = parseAuthCallbackUrl(window.location.href);
    if (parsed.kind !== "none" && supabaseClient) {
      resolveRecoveryCallback(parsed, supabaseClient.auth).then((res) => {
        if (cancelled || !res) return;
        if (res.status === "ready" || res.status === "error") setRecovery(res);
        if (res.status === "signed_in") {
          try {
            window.history.replaceState(window.history.state, "", stripAuthParamsFromUrl(window.location.href));
          } catch {}
        }
      });
    } else if (parsed.kind === "error") {
      setRecovery({ status: "error", message: parsed.message });
    }
    if (supabaseClient) {
      try {
        const { data } = supabaseClient.auth.onAuthStateChange((event) => {
          if (event === "PASSWORD_RECOVERY") {
            setRecovery((prev) => (prev && prev.status === "done" ? prev : { status: "ready" }));
          }
        });
        sub = data?.subscription || null;
      } catch {}
    }
    return () => {
      cancelled = true;
      try {
        sub?.unsubscribe?.();
      } catch {}
    };
  }, []);

  const clearRecoveryUrl = () => {
    if (Platform.OS !== "web" || typeof window === "undefined" || !window.history) return;
    try {
      window.history.replaceState(window.history.state, "", stripAuthParamsFromUrl(window.location.href));
    } catch {}
  };

  if (!engineRef.current) {
    engineRef.current = createSyncEngine({
      transport,
      keyStore,
      loadOutbox,
      saveOutbox,
      configured: syncConfigured,
      onStatus: ({ state, error }) => {
        setSyncState(state);
        setSyncError(error);
      },
    });
  }

  const refreshSyncMeta = useCallback(async (pairId) => {
    if (!syncConfigured || !transport) {
      setSyncUser(null);
      setSyncLink(null);
      setSyncState("unconfigured");
      return;
    }
    try {
      const user = await transport.getUser();
      setSyncUser(user);
      const link = pairId ? await keyStore.getSpaceLink(pairId) : null;
      setSyncLink(link);
      if (!user) setSyncState("signed_out");
      else if (link) setSyncState("paired");
      else setSyncState("signed_out");
    } catch {
      setSyncUser(null);
    }
  }, []);

  const persist = useCallback(
    async (next) => {
      const cur = latestDataRef.current;
      const merged = {
        activeId: next.activeId !== undefined ? next.activeId : cur.activeId,
        pairs: next.pairs !== undefined ? next.pairs : cur.pairs,
        sessions: next.sessions !== undefined ? next.sessions : cur.sessions,
        soloNotes: next.soloNotes !== undefined ? next.soloNotes : cur.soloNotes,
      };
      latestDataRef.current = merged;
      setActiveId(merged.activeId);
      setPairs(merged.pairs);
      setAllSessions(merged.sessions);
      setAllSoloNotes(merged.soloNotes);

      const res = await saveAll(merged);
      if (!res.ok) {
        setSaveError(res.error || "Could not save changes to this device.");
      } else {
        setSaveError(null);
      }
      return res;
    },
    []
  );

  const boot = useCallback(async () => {
    setLoadError(null);
    const [loaded, savedDraft, prefs, lockCap] = await Promise.all([
      loadAll(),
      loadDraft(),
      loadPrefs(),
      getAppLockCapability(),
    ]);

    setAppLockSupported(!!lockCap.supported);
    setAppLockAvailable(!!lockCap.available);
    const lockOn = !!prefs?.appLockEnabled && !!lockCap.available;
    setAppLockEnabled(lockOn);
    setLocked(lockOn);

    if (loaded.status === "error") {
      setLoadError(loaded);
      setReady(true);
      return;
    }

    const d = loaded.data;
    let ps = activePairs(d.pairs);
    let aid = d.activeId;
    if (!ps.length) {
      // Create an initial relationship in memory cleanly without writing a phantom record
      // until the user actually edits or saves something.
      const first = newPair();
      ps = [first];
      aid = first.id;
    }
    setPairs(ps);
    setActiveId(aid || ps[0].id);
    setAllSessions(d.sessions || []);
    setAllSoloNotes(d.soloNotes || []);
    setDraft(savedDraft || null);
    setReady(true);
    await refreshSyncMeta(aid || ps[0].id);
  }, [refreshSyncMeta]);

  useEffect(() => {
    boot();
    AccessibilityInfo.isReduceMotionEnabled()
      .then((v) => setReduceMotion(!!v))
      .catch(() => {});
    registerServiceWorker();
  }, [boot]);

  // Re-check app lock when returning from background
  useEffect(() => {
    if (!appLockEnabled) return undefined;
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "background") setLocked(true);
    });
    return () => sub.remove();
  }, [appLockEnabled]);

  const unlockApp = useCallback(async () => {
    const res = await authenticateAppLock("Unlock TEA Time");
    if (res.success) setLocked(false);
    else if (res.error) showDialog("Could not verify identity", res.error);
  }, []);

  useEffect(() => {
    if (ready && locked) {
      unlockApp();
    }
  }, [ready, locked, unlockApp]);

  // Refresh sync link whenever active relationship changes
  useEffect(() => {
    if (ready && activeId) {
      refreshSyncMeta(activeId);
      setLastJoinCode(null);
    }
  }, [ready, activeId, refreshSyncMeta]);

  const runSyncForActive = useCallback(
    async ({ fullUpload = false } = {}) => {
      if (!syncConfigured || !transport) return;
      const cur = latestDataRef.current;
      const p = activePairs(cur.pairs).find((x) => x.id === cur.activeId) || cur.pairs[0];
      if (!p) return;
      try {
        const res = await engineRef.current.syncPair({
          pair: p,
          sessions: cur.sessions,
          fullUpload,
        });
        if (!res.skipped) {
          const otherSessions = cur.sessions.filter((s) => s.pairId !== p.id);
          const nextPairs = cur.pairs.map((x) => (x.id === p.id ? res.pair : x));
          await persist({ pairs: nextPairs, sessions: [...res.sessions, ...otherSessions] });
          const link = await keyStore.getSpaceLink(p.id);
          setSyncLink(link);
        }
      } catch {
        // Error surfaced in syncError / syncState
      }
    },
    [persist]
  );

  // Sync automatically on open when paired
  useEffect(() => {
    if (ready && syncConfigured && syncUser && syncLink && !locked) {
      runSyncForActive();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, !!syncUser, syncLink?.spaceId, locked]);

  const go = (s) => {
    setScreen(s);
    scroller.current?.scrollTo({ y: 0, animated: !reduceMotion });
  };

  /* ---- Recovery screen on storage read/parse error (never overwrites raw data) ---- */
  if (loadError) {
    return (
      <SafeAreaProvider>
        <StatusBar style="dark" />
        <SafeAreaView style={{ flex: 1, backgroundColor: C.porcelain }} edges={["top", "bottom", "left", "right"]}>
          <View style={{ flex: 1, padding: 24, justifyContent: "center" }}>
            <Eyebrow color={C.E}>Storage issue</Eyebrow>
            <Display size={26} style={{ marginTop: 10 }}>
              We kept your saved data safe.
            </Display>
            <Body style={{ marginTop: 12 }}>
              TEA Time couldn't read the saved record cleanly, so nothing was overwritten. Your raw
              data is still untouched
              {loadError.backupKey ? " and a backup copy was preserved on this phone." : "."}
            </Body>
            <Body size={13.5} style={{ marginTop: 10 }}>
              {loadError.error}
            </Body>
            <View style={{ marginTop: 24 }}>
              <Btn full onPress={boot}>
                Try loading again
              </Btn>
              {loadError.backupKey ? (
                <View style={{ marginTop: 10 }}>
                  <Btn
                    full
                    tone="quiet"
                    onPress={async () => {
                      const raw = await getCorruptBackup(loadError.backupKey);
                      if (raw) {
                        const res = await shareText({ message: raw, title: "TEA Time raw recovery" });
                        if (res.method === "clipboard") {
                          showDialog("Copied raw backup", "Raw data copied to your clipboard.");
                        }
                      }
                    }}
                  >
                    Share raw backup copy
                  </Btn>
                </View>
              ) : null}
              <View style={{ marginTop: 10 }}>
                <Btn
                  full
                  tone="danger"
                  onPress={() =>
                    showDialog(
                      "Reset TEA Time storage?",
                      "This clears the unreadable primary record so the app can start fresh. Your preserved raw backup key stays on-device.",
                      [
                        { text: "Cancel", style: "cancel" },
                        {
                          text: "Reset",
                          style: "destructive",
                          onPress: async () => {
                            await wipeAll();
                            setLoadError(null);
                            boot();
                          },
                        },
                      ]
                    )
                  }
                >
                  Start fresh
                </Btn>
              </View>
            </View>
          </View>
        </SafeAreaView>
      </SafeAreaProvider>
    );
  }

  if (!ready)
    return (
      <SafeAreaProvider>
        <View
          style={{
            flex: 1,
            backgroundColor: C.porcelain,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <ActivityIndicator color={C.ink} />
        </View>
      </SafeAreaProvider>
    );

  /* ---- Optional local app lock gate ---- */
  if (locked) {
    return (
      <SafeAreaProvider>
        <StatusBar style="dark" />
        <SafeAreaView style={{ flex: 1, backgroundColor: C.porcelain }} edges={["top", "bottom", "left", "right"]}>
          <View style={{ flex: 1, padding: 24, justifyContent: "center", alignItems: "center" }}>
            <Text style={{ fontFamily: MONO, fontSize: 11, letterSpacing: 3.2, color: C.soft }}>
              T · E · A
            </Text>
            <Display size={26} style={{ marginTop: 10, textAlign: "center" }}>
              TEA Time is locked
            </Display>
            <Body style={{ marginTop: 10, textAlign: "center", marginBottom: 24 }}>
              Unlock with Face ID, Touch ID, or your device passcode.
            </Body>
            <Btn onPress={unlockApp}>Unlock</Btn>
          </View>
        </SafeAreaView>
      </SafeAreaProvider>
    );
  }

  const visiblePairs = activePairs(pairs);
  const pair = visiblePairs.find((p) => p.id === activeId) || visiblePairs[0] || newPair();
  const sessions = sessionsFor(allSessions, pair.id);
  const soloNotes = soloNotesFor(allSoloNotes, pair.id);
  const A = pair.names?.a || "Partner A";
  const B = pair.names?.b || "Partner B";
  const inSession = screen === "session" || screen === "solo";

  const updatePair = async (id, patch) => {
    const ts = Date.now();
    await persist({
      pairs: pairs.map((p) => (p.id === id ? { ...p, ...patch, updatedAt: ts } : p)),
    });
    if (syncConfigured && syncLink) {
      await engineRef.current.enqueuePairMeta(id, ts);
      runSyncForActive();
    }
  };

  const toggleVow = async (sid, cid) => {
    const ts = Date.now();
    let changedVow = null;
    let changedPairId = pair.id;
    const nextAll = allSessions.map((s) => {
      if (s.id !== sid) return s;
      changedPairId = s.pairId;
      return {
        ...s,
        vows: (s.vows || []).map((v) => {
          if (v.id !== cid) return v;
          changedVow = { ...v, done: !v.done, updatedAt: ts };
          return changedVow;
        }),
      };
    });
    await persist({ sessions: nextAll });
    if (detail && detail.id === sid) {
      const updated = nextAll.find((s) => s.id === sid);
      if (updated) setDetail(updated);
    }
    if (changedVow && syncConfigured && syncLink) {
      await engineRef.current.enqueueVow(changedPairId, sid, changedVow);
      runSyncForActive();
    }
  };

  const removeSession = async (id) => {
    const ts = Date.now();
    const nextAll = allSessions.map((s) =>
      s.id === id ? { ...s, deletedAt: ts, updatedAt: ts } : s
    );
    await persist({ sessions: nextAll });
    if (syncConfigured && syncLink) {
      const tomb = nextAll.find((s) => s.id === id);
      if (tomb) await engineRef.current.enqueueSession(tomb.pairId, tomb);
      runSyncForActive();
    }
  };

  const deleteSolo = async (id) => {
    const nextSolo = allSoloNotes.filter((n) => n.id !== id);
    await persist({ soloNotes: nextSolo });
  };

  const bringSoloIntoSession = (note) => {
    const d = draftFromSolo(note, note.authorSide || "a");
    setSessionInitialDraft(d);
    go("session");
  };

  const handleToggleAppLock = async (nextVal) => {
    if (nextVal) {
      if (!appLockAvailable) {
        showDialog("Unavailable", "Enable Face ID, Touch ID, or a passcode in device settings first.");
        return;
      }
      const res = await authenticateAppLock("Enable App Lock for TEA Time");
      if (!res.success) return;
    }
    setAppLockEnabled(nextVal);
    await savePrefs({ ...(await loadPrefs()), appLockEnabled: nextVal });
  };

  const handleExportBackup = () => {
    showDialog(
      "Unencrypted backup warning",
      "The exported JSON file is plain text (not encrypted). Store it somewhere private and delete copies you no longer need.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Export backup",
          onPress: async () => {
            try {
              const payload = prepareExportData(latestDataRef.current);
              const fileName = `tea-time-backup-${new Date().toISOString().slice(0, 10)}.json`;
              const expRes = await exportJsonBackup(fileName, JSON.stringify(payload, null, 2));
              if (expRes.method === "download") {
                showDialog("Backup downloaded", `Saved ${fileName}. Keep it somewhere private — it is unencrypted.`);
              } else if (expRes.method === "saved" && expRes.uri) {
                showDialog("Backup saved", expRes.uri);
              }
            } catch (e) {
              showDialog("Export failed", e?.message || "Could not create backup file.");
            }
          },
        },
      ]
    );
  };

  const handleImportBackup = async () => {
    try {
      const picked = await pickJsonBackup();
      if (picked.canceled) return;
      const text = picked.text;
      let parsed;
      try {
        parsed = JSON.parse(text);
      } catch {
        showDialog("Invalid file", "That file isn't valid JSON.");
        return;
      }
      const checked = validateBackup(parsed);
      if (!checked.ok) {
        showDialog("Invalid backup", checked.error);
        return;
      }
      const { pairs: inPairs, sessions: inSessions, soloNotes: inSolo } = checked.data;
      showDialog(
        "Import backup",
        `Found ${inPairs.length} relationship(s), ${inSessions.length} conversation(s), and ${inSolo.length} private solo note(s). How should we import?`,
        [
          { text: "Cancel", style: "cancel" },
          {
            text: "Merge",
            onPress: async () => {
              const merged = mergeBackupData(latestDataRef.current, checked.data, "merge");
              await persist(merged);
              showDialog("Imported", "Backup merged safely.");
            },
          },
          {
            text: "Replace all",
            style: "destructive",
            onPress: async () => {
              const replaced = mergeBackupData(latestDataRef.current, checked.data, "replace");
              await persist(replaced);
              showDialog("Restored", "Local data replaced with backup.");
            },
          },
        ]
      );
    } catch (e) {
      showDialog("Import failed", e?.message || "Could not read backup file.");
    }
  };

  const syncActions = {
    async signUp(em, pw) {
      await engineRef.current.signUp(em, pw);
      await refreshSyncMeta(pair.id);
    },
    async signIn(em, pw) {
      await engineRef.current.signIn(em, pw);
      await refreshSyncMeta(pair.id);
    },
    async requestPasswordReset(em, redirectTo) {
      if (!supabaseClient) throw new Error("Sync backend is not configured.");
      const { error } = await supabaseClient.auth.resetPasswordForEmail(em, { redirectTo });
      if (error) throw error;
    },
    async signOut() {
      await engineRef.current.signOut();
      setLastJoinCode(null);
      await refreshSyncMeta(pair.id);
    },
    async createSpace(p, pp) {
      const res = await engineRef.current.createSpace(p, pp);
      setLastJoinCode(res.joinCode);
      setSyncLink(res.link);
      await runSyncForActive({ fullUpload: true });
      return res;
    },
    async joinSpace(pairId, code, pp) {
      const res = await engineRef.current.joinSpace(pairId, code, pp);
      setSyncLink(res.link);
      await runSyncForActive({ fullUpload: false });
      return res;
    },
    async rotateCode(pairId) {
      const res = await engineRef.current.rotateJoinCode(pairId);
      setLastJoinCode(res.joinCode);
      return res;
    },
    async syncNow() {
      await runSyncForActive();
    },
    async unlinkPair(pairId) {
      await engineRef.current.unlinkPair(pairId);
      setSyncLink(null);
      setLastJoinCode(null);
    },
  };

  const saveSharedSession = async (tagged) => {
    const nextAll = [tagged, ...allSessions];
    await persist({ sessions: nextAll });
    if (syncConfigured && syncLink) {
      await engineRef.current.enqueueSession(pair.id, tagged);
      runSyncForActive();
    }
    const count = sessionsFor(nextAll, pair.id).length;
    setDetail(tagged);
    setCupMoment(
      justFinishedCup(count)
        ? { count: Math.floor(count / 3), glaze: glazeUnlockedAt(count) }
        : null
    );
    go("detail");
  };

  const startSessionWithTopic = (topicText) => {
    setTopicsOpen(false);
    setSessionInitialDraft({
      mode: "duo",
      stage: "topic",
      topic: topicText,
      custom: topicText,
      seedKey: String(Date.now()),
    });
    go("session");
  };

  const openManualLog = (prefill = null) => {
    setTopicsOpen(false);
    setActionsOpen(false);
    setWheelOpen(false);
    setWheelReturnToManual(false);
    setManualExternalEmotions(null);
    setManualPrefill(prefill);
    setManualOpen(true);
  };

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <SafeAreaView
        style={{ flex: 1, backgroundColor: C.porcelain }}
        edges={["top", "left", "right", "bottom"]}
      >
        {/* ---- Minimal top header ---- */}
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            paddingHorizontal: 20,
            paddingTop: 20,
            paddingBottom: 10,
            borderBottomWidth: 1,
            borderBottomColor: C.line,
          }}
        >
          <Pressable
            onPress={() => {
              setSessionInitialDraft(null);
              go("home");
            }}
            accessibilityRole="header"
            accessibilityLabel="TEA Time"
            style={{ minHeight: 44, justifyContent: "center", flexShrink: 0 }}
          >
            <Image
              source={require("./assets/logo-header.png")}
              resizeMode="contain"
              accessibilityLabel="TEA Time"
              style={{ width: 129, height: 53, flexShrink: 0 }}
            />
          </Pressable>
          <View style={{ flexDirection: "row", alignItems: "center" }}>
          {syncLink && !inSession && (
            <Pressable
              onPress={() => go("people")}
              accessibilityRole="button"
              accessibilityLabel="Sync status"
              style={{ minHeight: 44, justifyContent: "center", paddingHorizontal: 6 }}
            >
              <Text
                style={{
                  fontFamily: MONO,
                  fontSize: 10.5,
                  letterSpacing: 1,
                  color:
                    syncState === "synced"
                      ? C.A
                      : syncState === "error"
                      ? C.E
                      : syncState === "offline"
                      ? C.warn
                      : C.soft,
                }}
              >
                {syncState === "syncing" ? "SYNCING…" : syncState.toUpperCase()}
              </Text>
            </Pressable>
          )}
            <View
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={{ flexDirection: "row", alignItems: "center", marginLeft: 10 }}
            >
              {[C.T, C.E, C.A].map((c) => (
                <View
                  key={c}
                  style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: c, marginLeft: 5 }}
                />
              ))}
            </View>
          </View>
        </View>

        {/* ---- Save error warning banner (never swallowed!) ---- */}
        {saveError ? (
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              backgroundColor: C.warnBg,
              borderBottomWidth: 1,
              borderBottomColor: C.warn,
              paddingHorizontal: 16,
              paddingVertical: 10,
            }}
          >
            <Text style={{ flex: 1, fontFamily: SANS, fontSize: 13.5, color: C.ink, marginRight: 8 }}>
              Save failed: {saveError}
            </Text>
            <Btn small tone="quiet" onPress={() => persist({})}>
              Retry
            </Btn>
          </View>
        ) : null}

        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <ScrollView
            ref={scroller}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 32 }}
          >
            {screen === "home" && (
              <Home
                pair={pair}
                pairs={visiblePairs}
                sessions={sessions}
                soloNotes={soloNotes}
                draft={draft}
                go={(s) => {
                  setSessionInitialDraft(null);
                  go(s);
                }}
                openDetail={(s) => {
                  setDetail(s);
                  go("detail");
                }}
                toggleVow={toggleVow}
                onResumeDraft={() => {
                  if (!draft) return;
                  setSessionInitialDraft(draft);
                  go(draft.mode === "solo" ? "solo" : "session");
                }}
                onDiscardDraft={async () => {
                  setDraft(null);
                  await clearDraft();
                }}
                onBringSolo={bringSoloIntoSession}
                onDeleteSolo={deleteSolo}
                onOpenTopics={() => setTopicsOpen(true)}
                onOpenWheel={() => {
                  setWheelInitial([]);
                  setWheelTargetSide("a");
                  setWheelReturnToManual(false);
                  setWheelOpen(true);
                }}
                onOpenActions={() => setActionsOpen(true)}
                onOpenManualLog={() => openManualLog(null)}
              />
            )}

            {inSession && (
              <Session
                key={screen + (sessionInitialDraft?.fromSoloId || "") + (sessionInitialDraft?.seedKey || "")}
                A={A}
                B={B}
                kind={pair.kind}
                mode={screen === "solo" ? "solo" : "duo"}
                initialDraft={sessionInitialDraft}
                onDraftChange={async (d) => {
                  setDraft(d);
                  await saveDraft(d);
                }}
                onDiscardDraft={async () => {
                  setDraft(null);
                  setSessionInitialDraft(null);
                  await clearDraft();
                }}
                onFinish={async (s) => {
                  const tagged = { ...s, pairId: pair.id };
                  setDraft(null);
                  setSessionInitialDraft(null);
                  await clearDraft();

                  if (isSoloSession(tagged)) {
                    // Strictly local & private: NEVER added to allSessions, NEVER synced, NEVER counts for cups!
                    const nextSolo = [tagged, ...allSoloNotes];
                    await persist({ soloNotes: nextSolo });
                    setDetail(tagged);
                    setCupMoment(null);
                    go("detail");
                    return;
                  }

                  await saveSharedSession(tagged);
                }}
                onQuit={() => {
                  setSessionInitialDraft(null);
                  go("home");
                }}
              />
            )}

            {screen === "history" && (
              <HistoryScreen
                sessions={sessions}
                open={(s) => {
                  setDetail(s);
                  go("detail");
                }}
                remove={removeSession}
                onOpenManualLog={() => openManualLog(null)}
              />
            )}

            {screen === "patterns" && (
              <PatternsScreen sessions={sessions} pairNames={pair.names} />
            )}

            {screen === "detail" && detail && (
              <DetailScreen
                s={detail}
                pairNames={pair.names}
                cupMoment={cupMoment}
                toggleVow={toggleVow}
                onBringSolo={bringSoloIntoSession}
                onSeeShelf={() => {
                  setCupMoment(null);
                  go("shelf");
                }}
                back={() => {
                  const wasSolo = isSoloSession(detail);
                  setCupMoment(null);
                  go(wasSolo ? "home" : "history");
                }}
              />
            )}

            {screen === "shelf" && (
              <Shelf
                sessions={sessions}
                names={pair.names}
                cupA={pair.cups?.a || "celadon"}
                cupB={pair.cups?.b || "sage"}
                setCup={(side, id) =>
                  updatePair(pair.id, { cups: { ...pair.cups, [side]: id } })
                }
                back={() => go("home")}
              />
            )}

            {screen === "why" && (
              <Why
                back={() => go("home")}
                onStart={() => {
                  setSessionInitialDraft(null);
                  go("session");
                }}
              />
            )}

            {screen === "people" && (
              <People
                pairs={visiblePairs}
                activeId={pair.id}
                sessions={sharedSessions(allSessions)}
                soloNotes={allSoloNotes}
                version={VERSION}
                go={go}
                appLockEnabled={appLockEnabled}
                appLockAvailable={appLockAvailable}
                appLockSupported={appLockSupported}
                onToggleAppLock={handleToggleAppLock}
                onExportBackup={handleExportBackup}
                onImportBackup={handleImportBackup}
                syncInfo={{
                  configured: syncConfigured,
                  state: syncState,
                  error: syncError,
                  user: syncUser,
                  link: syncLink,
                  lastJoinCode,
                }}
                syncActions={syncActions}
                resetRequestKey={peopleResetRequest}
                onSelect={async (id) => {
                  await persist({ activeId: id });
                  go("home");
                }}
                onSave={(id, patch) => updatePair(id, patch)}
                onAdd={async (draftPair) => {
                  const p = newPair(draftPair);
                  await persist({ pairs: [...pairs, p], activeId: p.id });
                  go("home");
                }}
                onRemove={async (id) => {
                  const rest = pairs.filter((p) => p.id !== id);
                  const nextPairs = rest.length ? rest : [newPair()];
                  await persist({
                    pairs: nextPairs,
                    activeId: nextPairs[0].id,
                    sessions: allSessions.filter((s) => s.pairId !== id),
                    soloNotes: allSoloNotes.filter((n) => n.pairId !== id),
                  });
                }}
                onWipe={async () => {
                  if (syncConfigured) {
                    try {
                      await engineRef.current.deleteAccountAndClearKeys(pairs.map((p) => p.id));
                    } catch (e) {
                      showDialog(
                        "Server account deletion failed",
                        e?.message || "Could not delete remote account. Local data was not wiped so you can retry."
                      );
                      return;
                    }
                  }
                  await wipeAll();
                  const first = newPair();
                  latestDataRef.current = {
                    activeId: first.id,
                    pairs: [first],
                    sessions: [],
                    soloNotes: [],
                  };
                  setPairs([first]);
                  setActiveId(first.id);
                  setAllSessions([]);
                  setAllSoloNotes([]);
                  setDraft(null);
                  setSessionInitialDraft(null);
                  setDetail(null);
                  setSyncUser(null);
                  setSyncLink(null);
                  setLastJoinCode(null);
                  setAppLockEnabled(false);
                  setSaveError(null);
                  // Deliberately do NOT immediately re-save a phantom empty record!
                  go("home");
                }}
              />
            )}
          </ScrollView>
        </KeyboardAvoidingView>

        {/* ---- Accessible bottom tab bar (>= 44pt targets, hidden during active session) ---- */}
        {!inSession && (
          <View
            accessibilityRole="tablist"
            style={{
              flexDirection: "row",
              borderTopWidth: 1,
              borderTopColor: C.line,
              backgroundColor: C.surface,
              paddingHorizontal: 6,
              paddingVertical: 6,
            }}
          >
            {TABS.map(([k, label]) => {
              const on =
                screen === k ||
                (k === "history" && screen === "detail" && !isSoloSession(detail)) ||
                (k === "people" && (screen === "why" || screen === "shelf"));
              return (
                <Pressable
                  key={k}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: on }}
                  accessibilityLabel={label}
                  onPress={() => go(k)}
                  style={{
                    flex: 1,
                    minHeight: 52,
                    alignItems: "center",
                    justifyContent: "center",
                    paddingHorizontal: 3,
                  }}
                >
                  <View
                    style={{
                      alignSelf: "stretch",
                      maxWidth: 150,
                      minHeight: 44,
                      borderRadius: 999,
                      alignItems: "center",
                      justifyContent: "center",
                      backgroundColor: on ? C.seafoam : "transparent",
                    }}
                  >
                  <Text
                    style={{
                      fontFamily: MONO,
                      fontSize: 11,
                      fontWeight: on ? "700" : "400",
                      letterSpacing: 0.9,
                      color: on ? C.ink : C.soft,
                    }}
                  >
                    {label.toUpperCase()}
                  </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        )}

        <TopicsExplorerSheet
          visible={topicsOpen}
          kind={pair.kind}
          onClose={() => setTopicsOpen(false)}
          onStartWithTopic={startSessionWithTopic}
          onQuickLogWithTopic={(t) => openManualLog({ topic: t })}
        />

                <ActionsExplorerSheet
          visible={actionsOpen}
          kind={pair.kind}
          onClose={() => setActionsOpen(false)}
          onUseActionInLog={(idea) => openManualLog({ actionA: idea })}
        />

        <ManualLogSheet
          visible={manualOpen}
          pair={pair}
          A={A}
          B={B}
          prefill={manualPrefill}
          externalEmotions={manualExternalEmotions}
          onClearExternalEmotions={() => setManualExternalEmotions(null)}
          onClose={() => setManualOpen(false)}
          onOpenWheel={(side, currentFeelings) => {
            setWheelTargetSide(side === "b" ? "b" : "a");
            setWheelInitial(Array.isArray(currentFeelings) ? currentFeelings : []);
            setWheelReturnToManual(true);
            setWheelOpen(true);
          }}
          onSave={async (sessionObj) => {
            setManualOpen(false);
            await saveSharedSession({ ...sessionObj, pairId: pair.id });
          }}
        />

        <EmotionWheelSheet
          visible={wheelOpen}
          initialSelected={wheelInitial}
          pickingForManual={wheelReturnToManual}
          targetSide={wheelTargetSide}
          personNames={{ a: A, b: B }}
          onClose={() => {
            setWheelOpen(false);
            setWheelReturnToManual(false);
          }}
          onUseEmotions={(words, chosenSide) => {
            const target = chosenSide === "b" ? "b" : "a";
            setWheelOpen(false);
            if (wheelReturnToManual) {
              setWheelReturnToManual(false);
              setManualExternalEmotions({ side: target, words });
            } else {
              openManualLog(target === "b" ? { feelingsB: words } : { feelingsA: words });
            }
          }}
        />


        <PasswordRecoveryOverlay
          recovery={recovery}
          onSubmit={async (pw) => {
            if (!supabaseClient) throw new Error("Sync backend is not configured.");
            const { error } = await supabaseClient.auth.updateUser({ password: pw });
            if (error) throw error;
            clearRecoveryUrl();
            setRecovery({ status: "done" });
            await refreshSyncMeta(latestDataRef.current.activeId);
          }}
          onCancel={() => {
            clearRecoveryUrl();
            setRecovery(null);
          }}
          onDone={() => {
            clearRecoveryUrl();
            setRecovery(null);
          }}
          onRequestNewLink={() => {
            clearRecoveryUrl();
            setRecovery(null);
            setPeopleResetRequest((n) => n + 1);
            go("people");
          }}
        />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

export default function App() {
  return (
    <DialogProvider>
      <AppInner />
    </DialogProvider>
  );
}
