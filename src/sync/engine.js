import {
  KDF_NAME,
  KDF_ITERATIONS,
  generateSalt,
  bytesToBase64,
  generateJoinCode,
  hashJoinCode,
  deriveSpaceKey,
  buildAAD,
  encryptJSON,
  decryptJSON,
  createKeyVerifier,
  verifyKey,
} from "./crypto.js";
import { makeId } from "../ids.js";
import { isSoloSession } from "../domain.js";

/**
 * Option C End-to-End Encrypted Sync Engine.
 *
 * State machine:
 *   unconfigured -> no Supabase env vars (local-only mode)
 *   signed_out   -> configured, user not signed in
 *   paired       -> signed in & space key unlocked locally
 *   syncing      -> sync round-trip in flight
 *   synced       -> last sync succeeded
 *   offline      -> network unreachable; edits stay queued in outbox
 *   error        -> recoverable error (wrong passphrase, server error, etc.)
 *
 * HARD INVARIANT:
 *   Solo prep entries (isSolo: true or mode === "solo") are NEVER encrypted
 *   for upload and NEVER transmitted by this engine.
 */

const JOIN_CODE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

function toMs(iso) {
  if (!iso) return 0;
  const n = typeof iso === "number" ? iso : Date.parse(iso);
  return Number.isFinite(n) ? n : 0;
}

function toIso(ms) {
  return new Date(typeof ms === "number" && Number.isFinite(ms) ? ms : Date.now()).toISOString();
}

function isNetworkError(err) {
  const msg = String(err?.message || err || "").toLowerCase();
  return (
    msg.includes("network") ||
    msg.includes("fetch") ||
    msg.includes("offline") ||
    msg.includes("timeout") ||
    msg.includes("failed to connect")
  );
}

/**
 * Encrypts a shared session body (NEVER solo!) into a server row.
 * Plaintext server columns are strictly: id, space_id, occurred_at, minutes, updated_at, deleted_at.
 */
export function encryptSessionRow(keyBytes, spaceId, session) {
  if (!session || isSoloSession(session)) {
    throw new Error("Refusing to sync a solo prep entry.");
  }
  const updatedAt = session.updatedAt || session.date || Date.now();
  const body = {
    topic: session.topic || "",
    names: session.names || { a: "", b: "" },
    turns: Array.isArray(session.turns) ? session.turns : [],
    close: session.close || { vowA: "", vowB: "", thanksA: "", thanksB: "" },
    fromSoloId: null, // Never leak private solo note IDs to the server
    ...(session.manual
      ? {
          manual: true,
          feelings: Array.isArray(session.feelings) ? session.feelings : [],
          note: typeof session.note === "string" ? session.note : "",
        }
      : {}),
  };
  return {
    id: session.id,
    space_id: spaceId,
    occurred_at: toIso(session.date || updatedAt),
    minutes: Math.max(0, Math.round(session.minutes || 0)),
    payload: encryptJSON(keyBytes, body, buildAAD(spaceId, "session", session.id)),
    updated_at: toIso(updatedAt),
    deleted_at: session.deletedAt ? toIso(session.deletedAt) : null,
  };
}

/**
 * Encrypts a promise/vow row. Plaintext columns: id, space_id, session_id, who_side, done, updated_at, deleted_at.
 * The vow text itself is ALWAYS encrypted in text_payload.
 */
export function encryptVowRow(keyBytes, spaceId, sessionId, vow) {
  const updatedAt = vow.updatedAt || Date.now();
  return {
    id: vow.id,
    space_id: spaceId,
    session_id: sessionId,
    who_side: vow.whoSide === "b" ? "b" : "a",
    done: !!vow.done,
    text_payload: encryptJSON(
      keyBytes,
      { text: vow.text || "" },
      buildAAD(spaceId, "vow", vow.id)
    ),
    updated_at: toIso(updatedAt),
    deleted_at: vow.deletedAt ? toIso(vow.deletedAt) : null,
  };
}

export function encryptSpaceMeta(keyBytes, spaceId, pair) {
  return encryptJSON(
    keyBytes,
    {
      kind: pair.kind || "partner",
      names: pair.names || { a: "", b: "" },
      cups: pair.cups || { a: "celadon", b: "sage" },
    },
    buildAAD(spaceId, "space_meta", spaceId)
  );
}

export function decryptSessionRow(keyBytes, spaceId, row) {
  const body = decryptJSON(keyBytes, row.payload, buildAAD(spaceId, "session", row.id));
  return {
    id: row.id,
    date: toMs(row.occurred_at),
    minutes: row.minutes ?? (body.manual ? 0 : 1),
    topic: body.topic || "",
    mode: "duo",
    isSolo: false,
    manual: !!body.manual,
    feelings: body.manual && Array.isArray(body.feelings) ? body.feelings : [],
    note: body.manual && typeof body.note === "string" ? body.note : "",
    authorSide: null,
    names: body.names || { a: "", b: "" },
    turns: Array.isArray(body.turns) ? body.turns : [],
    close: body.close || { vowA: "", vowB: "", thanksA: "", thanksB: "" },
    headline: "",
    fromSoloId: null,
    updatedAt: toMs(row.updated_at),
    deletedAt: row.deleted_at ? toMs(row.deleted_at) : null,
  };
}

export function decryptVowRow(keyBytes, spaceId, row) {
  const body = decryptJSON(keyBytes, row.text_payload, buildAAD(spaceId, "vow", row.id));
  return {
    id: row.id,
    sessionId: row.session_id,
    whoSide: row.who_side === "b" ? "b" : "a",
    done: !!row.done,
    text: body.text || "",
    updatedAt: toMs(row.updated_at),
    deletedAt: row.deleted_at ? toMs(row.deleted_at) : null,
  };
}

export function decryptSpaceMeta(keyBytes, spaceId, envelope) {
  return decryptJSON(keyBytes, envelope, buildAAD(spaceId, "space_meta", spaceId));
}

export function createSyncEngine({
  transport,
  keyStore,
  loadOutbox,
  saveOutbox,
  configured = true,
  kdfIterations = KDF_ITERATIONS,
  onStatus = () => {},
}) {
  let state = configured ? "signed_out" : "unconfigured";
  let lastError = null;

  const setStatus = (next, err = null) => {
    state = next;
    lastError = err;
    onStatus({ state, error: lastError });
  };

  async function enqueue(item) {
    const outbox = await loadOutbox();
    const key = `${item.pairId}|${item.type}|${item.id}`;
    const filtered = outbox.filter((x) => `${x.pairId}|${x.type}|${x.id}` !== key);
    filtered.push({ ...item, queuedAt: Date.now() });
    await saveOutbox(filtered);
  }

  return {
    getState() {
      return { state, error: lastError };
    },

    async enqueueSession(pairId, session) {
      if (!session || isSoloSession(session)) return false; // Hard guard: solo NEVER queued
      await enqueue({ pairId, type: "session", id: session.id, updatedAt: session.updatedAt || Date.now() });
      return true;
    },

    async enqueueVow(pairId, sessionId, vow) {
      if (!vow) return false;
      await enqueue({
        pairId,
        type: "vow",
        id: vow.id,
        sessionId,
        updatedAt: vow.updatedAt || Date.now(),
      });
      return true;
    },

    async enqueuePairMeta(pairId, updatedAt = Date.now()) {
      await enqueue({ pairId, type: "space_meta", id: pairId, updatedAt });
      return true;
    },

    async signUp(email, password) {
      if (!configured || !transport) throw new Error("Sync backend is not configured.");
      const res = await transport.signUp(email.trim(), password);
      if (res.session || res.user) setStatus("signed_out", null);
      return res;
    },

    async signIn(email, password) {
      if (!configured || !transport) throw new Error("Sync backend is not configured.");
      const res = await transport.signIn(email.trim(), password);
      return res;
    },

    async signOut() {
      if (transport) await transport.signOut();
      setStatus(configured ? "signed_out" : "unconfigured", null);
    },

    /**
     * Create a new encrypted cloud space for a relationship pair and return a 6-char join code.
     */
    async createSpace(pair, passphrase) {
      if (!configured || !transport) throw new Error("Sync backend is not configured.");
      const spaceId = makeId();
      const salt = generateSalt();
      const saltB64 = bytesToBase64(salt);
      const keyBytes = deriveSpaceKey(passphrase, salt, kdfIterations);
      const verifier = createKeyVerifier(keyBytes, spaceId);
      const metaCiphertext = encryptSpaceMeta(keyBytes, spaceId, pair);
      const joinCode = generateJoinCode();
      const codeHash = hashJoinCode(joinCode);
      const expiresAt = Date.now() + JOIN_CODE_TTL_MS;

      await transport.createSpaceWithCode({
        spaceId,
        codeHash,
        expiresAt,
        kdf: KDF_NAME,
        kdfIterations,
        salt: saltB64,
        verifier,
        metaCiphertext,
      });

      const link = {
        spaceId,
        lastSyncedAt: null,
        pairedAt: Date.now(),
        kdf: KDF_NAME,
        kdfIterations,
      };
      await keyStore.setSpaceKey(pair.id, keyBytes);
      await keyStore.setSpaceLink(pair.id, link);
      setStatus("paired", null);
      return { spaceId, joinCode, expiresAt, link };
    },

    async rotateJoinCode(pairId) {
      const link = await keyStore.getSpaceLink(pairId);
      if (!link?.spaceId) throw new Error("This relationship isn't paired yet.");
      const joinCode = generateJoinCode();
      const expiresAt = Date.now() + JOIN_CODE_TTL_MS;
      await transport.rotateJoinCode({
        spaceId: link.spaceId,
        codeHash: hashJoinCode(joinCode),
        expiresAt,
      });
      return { joinCode, expiresAt };
    },

    /**
     * Join an existing encrypted space with a 6-char pairing code + shared passphrase.
     * Verifies passphrase against the stored verifier BEFORE persisting keys or modifying local data!
     */
    async joinSpace(pairId, joinCode, passphrase) {
      if (!configured || !transport) throw new Error("Sync backend is not configured.");
      const meta = await transport.joinSpaceByCode({ codeHash: hashJoinCode(joinCode) });
      const spaceId = meta.id || meta.space_id;
      const iterations = meta.kdf_iterations || kdfIterations;
      const keyBytes = deriveSpaceKey(passphrase, meta.salt, iterations);

      if (!verifyKey(keyBytes, spaceId, meta.verifier)) {
        const err = new Error("Wrong passphrase — could not unlock this shared space.");
        setStatus("error", err.message);
        throw err;
      }

      const decryptedMeta = meta.meta_ciphertext
        ? decryptSpaceMeta(keyBytes, spaceId, meta.meta_ciphertext)
        : null;

      const link = {
        spaceId,
        lastSyncedAt: null,
        pairedAt: Date.now(),
        kdf: meta.kdf || KDF_NAME,
        kdfIterations: iterations,
      };
      await keyStore.setSpaceKey(pairId, keyBytes);
      await keyStore.setSpaceLink(pairId, link);
      setStatus("paired", null);
      return { spaceId, link, decryptedMeta };
    },

    async unlinkPair(pairId) {
      await keyStore.removeSpaceKey(pairId);
      await keyStore.removeSpaceLink(pairId);
      const outbox = await loadOutbox();
      await saveOutbox(outbox.filter((x) => x.pairId !== pairId));
      setStatus(configured ? "signed_out" : "unconfigured", null);
    },

    /**
     * Full push + pull sync for one paired relationship.
     * Returns updated { pair, sessions, lastSyncedAt, pushedCount, pulledCount }.
     * Solo notes are NEVER touched or uploaded.
     */
    async syncPair({ pair, sessions, fullUpload = false }) {
      if (!configured || !transport) {
        setStatus("unconfigured", null);
        return { skipped: true, reason: "unconfigured" };
      }
      const link = await keyStore.getSpaceLink(pair.id);
      const keyBytes = await keyStore.getSpaceKey(pair.id);
      if (!link?.spaceId || !keyBytes) {
        return { skipped: true, reason: "unpaired" };
      }

      setStatus("syncing", null);
      const spaceId = link.spaceId;
      const pairSessions = (sessions || []).filter((s) => s && s.pairId === pair.id && !isSoloSession(s));
      const sessionMap = new Map(pairSessions.map((s) => [s.id, s]));

      try {
        // 1. Flush outbox (or full initial upload on first pair)
        const outbox = await loadOutbox();
        const mine = outbox.filter((x) => x.pairId === pair.id);
        const others = outbox.filter((x) => x.pairId !== pair.id);

        const sessionsToPush = new Map();
        const vowsToPush = new Map();
        let pushMeta = false;

        if (fullUpload) {
          for (const s of pairSessions) {
            if (isSoloSession(s)) continue;
            sessionsToPush.set(s.id, encryptSessionRow(keyBytes, spaceId, s));
            for (const v of s.vows || []) {
              vowsToPush.set(v.id, encryptVowRow(keyBytes, spaceId, s.id, v));
            }
          }
          pushMeta = true;
        } else if (!link.lastSyncedAt) {
          // On a freshly joined phone, upload only existing local shared sessions
          // without overwriting the space's encrypted metadata before pulling it.
          for (const s of pairSessions) {
            if (isSoloSession(s)) continue;
            sessionsToPush.set(s.id, encryptSessionRow(keyBytes, spaceId, s));
            for (const v of s.vows || []) {
              vowsToPush.set(v.id, encryptVowRow(keyBytes, spaceId, s.id, v));
            }
          }
        }

        for (const item of mine) {
          if (item.type === "space_meta") {
            pushMeta = true;
          } else if (item.type === "session") {
            const s = sessionMap.get(item.id);
            if (s && !isSoloSession(s)) {
              sessionsToPush.set(s.id, encryptSessionRow(keyBytes, spaceId, s));
              for (const v of s.vows || []) {
                vowsToPush.set(v.id, encryptVowRow(keyBytes, spaceId, s.id, v));
              }
            }
          } else if (item.type === "vow") {
            const s = sessionMap.get(item.sessionId);
            const v = s?.vows?.find((x) => x.id === item.id);
            if (s && v && !isSoloSession(s)) {
              vowsToPush.set(v.id, encryptVowRow(keyBytes, spaceId, s.id, v));
            }
          }
        }

        if (pushMeta) {
          await transport.updateSpaceMeta({
            spaceId,
            metaCiphertext: encryptSpaceMeta(keyBytes, spaceId, pair),
            metaUpdatedAt: pair.updatedAt || Date.now(),
          });
        }
        const sRows = Array.from(sessionsToPush.values());
        const vRows = Array.from(vowsToPush.values());
        await transport.upsertSessions(sRows);
        await transport.upsertVows(vRows);
        await saveOutbox(others);

        // 2. Pull remote changes since last sync (slightly overlapping cursor to avoid clock skew)
        const remote = await transport.pullChanges({
          spaceId,
          sinceIso: link.lastSyncedAt ? toIso(Math.max(0, link.lastSyncedAt - 2000)) : null,
        });

        let remoteMetaUpdatedAt = 0;
        let nextPair = pair;
        const spaceMeta = await transport.fetchSpaceMeta(spaceId);
        if (spaceMeta?.meta_ciphertext) {
          remoteMetaUpdatedAt = toMs(spaceMeta.meta_updated_at);
          if (remoteMetaUpdatedAt > (pair.updatedAt || 0)) {
            const dm = decryptSpaceMeta(keyBytes, spaceId, spaceMeta.meta_ciphertext);
            nextPair = {
              ...pair,
              kind: dm.kind || pair.kind,
              names: dm.names || pair.names,
              cups: dm.cups || pair.cups,
              updatedAt: remoteMetaUpdatedAt,
            };
          }
        }

        // 3. Merge sessions by id LWW (respecting tombstones)
        const mergedMap = new Map();
        for (const s of pairSessions) mergedMap.set(s.id, { ...s, vows: [...(s.vows || [])] });

        for (const row of remote.sessions || []) {
          const dec = decryptSessionRow(keyBytes, spaceId, row);
          const cur = mergedMap.get(dec.id);
          if (!cur) {
            mergedMap.set(dec.id, { ...dec, pairId: pair.id, vows: [] });
          } else if (dec.updatedAt > (cur.updatedAt || 0)) {
            mergedMap.set(dec.id, { ...dec, pairId: pair.id, vows: cur.vows || [] });
          }
        }

        // 4. Merge vows by id LWW (respecting tombstones)
        for (const vRow of remote.vows || []) {
          const decV = decryptVowRow(keyBytes, spaceId, vRow);
          const target = mergedMap.get(decV.sessionId);
          if (!target) continue;
          const vows = [...(target.vows || [])];
          const idx = vows.findIndex((x) => x.id === decV.id);
          const normalized = {
            id: decV.id,
            whoSide: decV.whoSide,
            done: decV.done,
            text: decV.text,
            updatedAt: decV.updatedAt,
            deletedAt: decV.deletedAt,
          };
          if (idx === -1) vows.push(normalized);
          else if (normalized.updatedAt > (vows[idx].updatedAt || 0)) vows[idx] = normalized;
          target.vows = vows;
        }

        const now = Date.now();
        await keyStore.setSpaceLink(pair.id, { ...link, lastSyncedAt: now });
        setStatus("synced", null);

        return {
          skipped: false,
          pair: nextPair,
          sessions: Array.from(mergedMap.values()).sort((a, b) => (b.date || 0) - (a.date || 0)),
          lastSyncedAt: now,
          pushedCount: sRows.length + vRows.length,
          pulledCount: (remote.sessions || []).length + (remote.vows || []).length,
        };
      } catch (err) {
        if (isNetworkError(err)) {
          setStatus("offline", "Offline — changes saved on this phone and queued for sync.");
          return { skipped: true, reason: "offline", error: err.message };
        }
        setStatus("error", err?.message || "Sync failed.");
        throw err;
      }
    },

    /**
     * Deletes the authenticated user's account and server-side memberships/solo-owned spaces,
     * then wipes all local space keys and outbox.
     */
    async deleteAccountAndClearKeys(pairIds = []) {
      if (configured && transport) {
        const user = await transport.getUser();
        if (user) {
          await transport.deleteMyAccount();
          try {
            await transport.signOut();
          } catch {
            // user already deleted
          }
        }
      }
      for (const pid of pairIds) {
        await keyStore.removeSpaceKey(pid);
        await keyStore.removeSpaceLink(pid);
      }
      await saveOutbox([]);
      setStatus(configured ? "signed_out" : "unconfigured", null);
    },
  };
}
