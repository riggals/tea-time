import test from "node:test";
import assert from "node:assert/strict";
import {
  bytesToBase64,
  base64ToBytes,
  generateSalt,
  generateJoinCode,
  JOIN_CODE_ALPHABET,
  hashJoinCode,
  deriveSpaceKey,
  buildAAD,
  encryptJSON,
  decryptJSON,
  createKeyVerifier,
  verifyKey,
} from "../src/sync/crypto.js";
import { createMemoryKeyStore } from "../src/sync/memoryKeyStore.js";
import { createSyncEngine, encryptSessionRow } from "../src/sync/engine.js";

/**
 * In-memory mock Supabase backend enforcing space membership and storing ONLY
 * ciphertext rows (matching supabase/schema.sql).
 */
function createMockBackend() {
  const users = new Map(); // email -> { id, email, password }
  let currentUser = null;
  const spaces = new Map();
  const members = new Map(); // spaceId -> Set(userId)
  const joinCodes = new Map(); // codeHash -> { spaceId, expiresAt, usedAt, attempts, maxAttempts }
  const sessions = new Map(); // id -> row
  const vows = new Map(); // id -> row
  let offline = false;

  const ensureOnline = () => {
    if (offline) throw new Error("Network request failed (offline)");
  };

  const makeTransport = () => {
    let sessionUser = null;
    return {
      async getUser() {
        return sessionUser;
      },
      async signUp(email, password) {
        ensureOnline();
        if (users.has(email)) throw new Error("Already exists");
        const u = { id: `u-${users.size + 1}`, email, password };
        users.set(email, u);
        sessionUser = u;
        currentUser = u;
        return { user: u, session: { access_token: "tok" } };
      },
      async signIn(email, password) {
        ensureOnline();
        const u = users.get(email);
        if (!u || u.password !== password) throw new Error("Invalid credentials");
        sessionUser = u;
        currentUser = u;
        return { user: u, session: { access_token: "tok" } };
      },
      async signOut() {
        sessionUser = null;
      },
      async createSpaceWithCode({ spaceId, codeHash, expiresAt, kdf, kdfIterations, salt, verifier, metaCiphertext }) {
        ensureOnline();
        if (!sessionUser) throw new Error("Auth required");
        spaces.set(spaceId, {
          id: spaceId,
          kdf,
          kdf_iterations: kdfIterations,
          salt,
          verifier,
          meta_ciphertext: metaCiphertext,
          meta_updated_at: new Date().toISOString(),
        });
        members.set(spaceId, new Set([sessionUser.id]));
        joinCodes.set(codeHash, { spaceId, expiresAt, usedAt: null, attempts: 0, maxAttempts: 10 });
        return { space_id: spaceId };
      },
      async joinSpaceByCode({ codeHash }) {
        ensureOnline();
        if (!sessionUser) throw new Error("Auth required");
        const jc = joinCodes.get(codeHash);
        if (!jc || jc.usedAt || jc.expiresAt <= Date.now() || jc.attempts >= jc.maxAttempts) {
          throw new Error("Invalid or expired pairing code");
        }
        jc.attempts++;
        jc.usedAt = Date.now();
        members.get(jc.spaceId).add(sessionUser.id);
        return spaces.get(jc.spaceId);
      },
      async rotateJoinCode({ spaceId, codeHash, expiresAt }) {
        ensureOnline();
        joinCodes.set(codeHash, { spaceId, expiresAt, usedAt: null, attempts: 0, maxAttempts: 10 });
      },
      async fetchSpaceMeta(spaceId) {
        ensureOnline();
        return spaces.get(spaceId);
      },
      async updateSpaceMeta({ spaceId, metaCiphertext, metaUpdatedAt }) {
        ensureOnline();
        const s = spaces.get(spaceId);
        s.meta_ciphertext = metaCiphertext;
        s.meta_updated_at = new Date(metaUpdatedAt).toISOString();
      },
      async upsertSessions(rows) {
        ensureOnline();
        for (const r of rows) sessions.set(r.id, r);
      },
      async upsertVows(rows) {
        ensureOnline();
        for (const r of rows) vows.set(r.id, r);
      },
      async pullChanges({ spaceId, sinceIso }) {
        ensureOnline();
        const cutoff = sinceIso ? Date.parse(sinceIso) : 0;
        const sRows = Array.from(sessions.values()).filter(
          (r) => r.space_id === spaceId && Date.parse(r.updated_at) > cutoff
        );
        const vRows = Array.from(vows.values()).filter(
          (r) => r.space_id === spaceId && Date.parse(r.updated_at) > cutoff
        );
        return { sessions: sRows, vows: vRows };
      },
      async deleteMyAccount() {
        ensureOnline();
        if (!sessionUser) throw new Error("Auth required");
        const uid = sessionUser.id;
        for (const [sid, set] of members.entries()) {
          if (!set.has(uid)) continue;
          set.delete(uid);
          if (set.size === 0) {
            members.delete(sid);
            spaces.delete(sid);
            for (const [k, v] of sessions.entries()) if (v.space_id === sid) sessions.delete(k);
            for (const [k, v] of vows.entries()) if (v.space_id === sid) vows.delete(k);
          }
        }
        users.delete(sessionUser.email);
        sessionUser = null;
      },
    };
  };

  return {
    spaces,
    members,
    sessions,
    vows,
    setOffline(v) { offline = v; },
    makeTransport,
  };
}

function memOutbox() {
  let box = [];
  return {
    async loadOutbox() { return [...box]; },
    async saveOutbox(items) { box = [...items]; },
    peek() { return box; },
  };
}

test("base64 pure-JS round-trip handles arbitrary byte lengths", () => {
  for (const len of [0, 1, 2, 3, 4, 15, 24, 32, 100]) {
    const src = new Uint8Array(len).map((_, i) => (i * 37) & 255);
    const enc = bytesToBase64(src);
    const dec = base64ToBytes(enc);
    assert.deepEqual(dec, src);
  }
  assert.throws(() => base64ToBytes("not!valid"));
});

test("generateJoinCode uses unambiguous alphabet excluding 0/O/1/I", () => {
  const seen = new Set();
  for (let i = 0; i < 300; i++) {
    const code = generateJoinCode();
    assert.equal(code.length, 6);
    for (const ch of code) {
      assert.ok(JOIN_CODE_ALPHABET.includes(ch));
      assert.ok(!"0O1I".includes(ch));
    }
    seen.add(code);
  }
  assert.ok(seen.size >= 298);
});

test("AEAD encrypt/decrypt: round-trip, unique nonces, wrong key, tampered ct/AAD, verifier", () => {
  const salt = generateSalt();
  const key = deriveSpaceKey("kettle-porch-cedar-lamp", salt, 10000);
  const wrongKey = deriveSpaceKey("wrong-passphrase-1234", salt, 10000);
  const aad = buildAAD("space-1", "session", "sess-1");

  const payload = { topic: "Holiday plans", feelings: ["tender", "hopeful"], note: "☕ quiet morning" };
  const e1 = encryptJSON(key, payload, aad);
  const e2 = encryptJSON(key, payload, aad);
  assert.notEqual(e1.nonce, e2.nonce);
  assert.deepEqual(decryptJSON(key, e1, aad), payload);

  // Wrong passphrase fails
  assert.throws(() => decryptJSON(wrongKey, e1, aad));
  // Wrong AAD (row/space swap attack) fails
  assert.throws(() => decryptJSON(key, e1, buildAAD("space-1", "session", "sess-2")));
  assert.throws(() => decryptJSON(key, e1, buildAAD("space-2", "session", "sess-1")));
  // Tampered ciphertext fails
  const badCt = e1.ct.slice(0, -4) + (e1.ct.slice(-4) === "AAAA" ? "BBBB" : "AAAA");
  assert.throws(() => decryptJSON(key, { ...e1, ct: badCt }, aad));

  // Verifier check
  const verifier = createKeyVerifier(key, "space-1");
  assert.equal(verifyKey(key, "space-1", verifier), true);
  assert.equal(verifyKey(wrongKey, "space-1", verifier), false);
  assert.equal(verifyKey(key, "space-2", verifier), false);
});

test("sync engine: unconfigured mode skips cleanly", async () => {
  const out = memOutbox();
  const eng = createSyncEngine({
    transport: null,
    keyStore: createMemoryKeyStore(),
    loadOutbox: out.loadOutbox,
    saveOutbox: out.saveOutbox,
    configured: false,
  });
  assert.equal(eng.getState().state, "unconfigured");
  const res = await eng.syncPair({ pair: { id: "p1" }, sessions: [] });
  assert.equal(res.skipped, true);
  assert.equal(res.reason, "unconfigured");
});

test("sync engine E2E: pair, zero plaintext, solo NEVER uploaded, wrong passphrase halts, offline retry, LWW vow toggle, tombstone, delete account", async () => {
  const backend = createMockBackend();
  const out1 = memOutbox();
  const out2 = memOutbox();
  const ks1 = createMemoryKeyStore();
  const ks2 = createMemoryKeyStore();
  const t1 = backend.makeTransport();
  const t2 = backend.makeTransport();

  const e1 = createSyncEngine({ transport: t1, keyStore: ks1, ...out1, configured: true, kdfIterations: 10000 });
  const e2 = createSyncEngine({ transport: t2, keyStore: ks2, ...out2, configured: true, kdfIterations: 10000 });

  await e1.signUp("alice@example.com", "password123");
  await e2.signUp("bob@example.com", "password456");

  const pair1 = {
    id: "pair-local-1",
    kind: "partner",
    names: { a: "Alice", b: "Bob" },
    cups: { a: "celadon", b: "sage" },
    updatedAt: 1000,
  };
  const sharedSess = {
    id: "sess-1",
    pairId: pair1.id,
    date: 1700000000000,
    updatedAt: 1000,
    deletedAt: null,
    topic: "SECRET_TOPIC_XYZ",
    mode: "duo",
    isSolo: false,
    names: { a: "Alice", b: "Bob" },
    turns: [{ who: "a", thoughts: "SECRET_THOUGHT_ABC", feelings: ["vulnerable"], ask: "SECRET_ASK", offer: "" }],
    close: { vowA: "SECRET_VOW_TEXT", vowB: "", thanksA: "SECRET_THANKS", thanksB: "" },
    vows: [{ id: "vow-1", whoSide: "a", text: "SECRET_VOW_TEXT", done: false, updatedAt: 1000, deletedAt: null }],
    minutes: 14,
  };
  const soloSess = {
    id: "solo-never-sync",
    pairId: pair1.id,
    date: 1700000000000,
    mode: "solo",
    isSolo: true,
    topic: "PRIVATE_SOLO_NEVER_UPLOAD",
    turns: [{ who: "a", thoughts: "PRIVATE_SOLO_THOUGHT" }],
    vows: [],
  };

  // Hard guard assertions on solo prep
  assert.throws(() => encryptSessionRow(new Uint8Array(32), "sp1", soloSess));
  assert.equal(await e1.enqueueSession(pair1.id, soloSess), false);

  const passphrase = "warm-teapot-window-evening";
  const created = await e1.createSpace(pair1, passphrase);
  assert.equal(created.joinCode.length, 6);

  // Initial upload (passes both shared & solo defensively — solo MUST NOT upload!)
  const up1 = await e1.syncPair({ pair: pair1, sessions: [sharedSess, soloSess], fullUpload: true });
  assert.equal(up1.skipped, false);
  assert.equal(backend.sessions.size, 1);
  assert.equal(backend.vows.size, 1);

  // Verify ZERO plaintext leaks on server!
  const dump = JSON.stringify({
    spaces: Array.from(backend.spaces.values()),
    sessions: Array.from(backend.sessions.values()),
    vows: Array.from(backend.vows.values()),
  });
  for (const secret of [
    "SECRET_TOPIC_XYZ",
    "SECRET_THOUGHT_ABC",
    "SECRET_ASK",
    "SECRET_VOW_TEXT",
    "SECRET_THANKS",
    "PRIVATE_SOLO_NEVER_UPLOAD",
    "PRIVATE_SOLO_THOUGHT",
    "Alice",
    "Bob",
  ]) {
    assert.ok(!dump.includes(secret), `Server leaked plaintext: ${secret}`);
  }

  // Wrong passphrase on Phone 2 fails immediately BEFORE saving keys
  await assert.rejects(() => e2.joinSpace("pair-bob-1", created.joinCode, "completely-wrong-pass"));
  assert.equal(await ks2.getSpaceKey("pair-bob-1"), null);

  // Rotate fresh single-use code and pair with RIGHT passphrase
  const rot = await e1.rotateJoinCode(pair1.id);
  assert.notEqual(rot.joinCode, created.joinCode);
  const joined = await e2.joinSpace("pair-bob-1", rot.joinCode, passphrase);
  assert.equal(joined.spaceId, created.spaceId);
  assert.equal(joined.decryptedMeta.names.a, "Alice");

  // Phone 2 pulls and decrypts full history
  const pair2 = { id: "pair-bob-1", kind: "partner", names: { a: "", b: "" }, cups: { a: "celadon", b: "sage" }, updatedAt: 0 };
  const pull2 = await e2.syncPair({ pair: pair2, sessions: [] });
  assert.equal(pull2.sessions.length, 1);
  assert.equal(pull2.sessions[0].topic, "SECRET_TOPIC_XYZ");
  assert.equal(pull2.sessions[0].vows[0].text, "SECRET_VOW_TEXT");
  assert.equal(pull2.sessions[0].vows[0].done, false);
  assert.equal(pull2.pair.names.a, "Alice");

  // Offline edit on Phone 2 queues in outbox
  const toggledVow = { ...pull2.sessions[0].vows[0], done: true, updatedAt: Date.now() + 5000 };
  const bobSessions = [{ ...pull2.sessions[0], vows: [toggledVow] }];
  await e2.enqueueVow(pair2.id, "sess-1", toggledVow);
  backend.setOffline(true);
  const offRes = await e2.syncPair({ pair: pull2.pair, sessions: bobSessions });
  assert.equal(offRes.skipped, true);
  assert.equal(offRes.reason, "offline");
  assert.equal(out2.peek().length, 1);

  // Reconnect: Phone 2 flushes vow toggle; Phone 1 receives it via LWW
  backend.setOffline(false);
  await e2.syncPair({ pair: pull2.pair, sessions: bobSessions });
  assert.equal(out2.peek().length, 0);
  const pull1 = await e1.syncPair({ pair: pair1, sessions: [sharedSess] });
  assert.equal(pull1.sessions[0].vows[0].done, true);

  // Tombstone deletion on Phone 1 propagates to Phone 2 (no resurrection!)
  const delTs = Date.now() + 10000;
  const tomb = { ...pull1.sessions[0], deletedAt: delTs, updatedAt: delTs };
  await e1.enqueueSession(pair1.id, tomb);
  await e1.syncPair({ pair: pair1, sessions: [tomb] });
  const pull2Del = await e2.syncPair({ pair: pull2.pair, sessions: bobSessions });
  assert.ok(pull2Del.sessions[0].deletedAt);

  // Alice deletes account: Bob remains a member so shared space stays intact
  await e1.deleteAccountAndClearKeys([pair1.id]);
  assert.equal(backend.spaces.has(created.spaceId), true);
  assert.equal(await ks1.getSpaceKey(pair1.id), null);

  // Bob (last remaining member) deletes account: space & ciphertext are permanently deleted
  await e2.deleteAccountAndClearKeys([pair2.id]);
  assert.equal(backend.spaces.has(created.spaceId), false);
  assert.equal(backend.sessions.size, 0);
  assert.equal(backend.vows.size, 0);
});
