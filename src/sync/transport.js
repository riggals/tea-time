/**
 * Thin Supabase transport adapter implementing the interface expected by engine.js.
 * Separates network calls from encryption/conflict-resolution logic so tests can
 * run against an in-memory mock transport with zero external servers.
 */
export function createSupabaseTransport(client) {
  return {
    async getUser() {
      const { data, error } = await client.auth.getUser();
      if (error) return null;
      return data?.user || null;
    },

    async signUp(email, password) {
      const { data, error } = await client.auth.signUp({ email, password });
      if (error) throw new Error(error.message || "Sign up failed.");
      return { user: data.user, session: data.session };
    },

    async signIn(email, password) {
      const { data, error } = await client.auth.signInWithPassword({ email, password });
      if (error) throw new Error(error.message || "Sign in failed.");
      return { user: data.user, session: data.session };
    },

    async signOut() {
      await client.auth.signOut();
    },

    async createSpaceWithCode({ spaceId, codeHash, expiresAt, kdf, kdfIterations, salt, verifier, metaCiphertext }) {
      const { data, error } = await client.rpc("create_space_with_code", {
        p_space_id: spaceId,
        p_code_hash: codeHash,
        p_expires_at: new Date(expiresAt).toISOString(),
        p_kdf: kdf,
        p_kdf_iterations: kdfIterations,
        p_salt: salt,
        p_verifier: verifier,
        p_meta_ciphertext: metaCiphertext,
      });
      if (error) throw new Error(error.message || "Could not create shared space.");
      return data;
    },

    async joinSpaceByCode({ codeHash }) {
      const { data, error } = await client.rpc("join_space_by_code", {
        p_code_hash: codeHash,
      });
      if (error) throw new Error(error.message || "Invalid or expired pairing code.");
      return data;
    },

    async rotateJoinCode({ spaceId, codeHash, expiresAt }) {
      const { error } = await client.rpc("rotate_join_code", {
        p_space_id: spaceId,
        p_code_hash: codeHash,
        p_expires_at: new Date(expiresAt).toISOString(),
      });
      if (error) throw new Error(error.message || "Could not rotate pairing code.");
    },

    async fetchSpaceMeta(spaceId) {
      const { data, error } = await client
        .from("spaces")
        .select("id, kdf, kdf_iterations, salt, verifier, meta_ciphertext, meta_updated_at")
        .eq("id", spaceId)
        .single();
      if (error) throw new Error(error.message || "Could not load space metadata.");
      return data;
    },

    async updateSpaceMeta({ spaceId, metaCiphertext, metaUpdatedAt }) {
      const { error } = await client
        .from("spaces")
        .update({
          meta_ciphertext: metaCiphertext,
          meta_updated_at: new Date(metaUpdatedAt).toISOString(),
          updated_at: new Date(metaUpdatedAt).toISOString(),
        })
        .eq("id", spaceId);
      if (error) throw new Error(error.message || "Could not update space metadata.");
    },

    async upsertSessions(rows) {
      if (!rows.length) return;
      const { error } = await client.from("sessions").upsert(rows, { onConflict: "id" });
      if (error) throw new Error(error.message || "Could not upload sessions.");
    },

    async upsertVows(rows) {
      if (!rows.length) return;
      const { error } = await client.from("vows").upsert(rows, { onConflict: "id" });
      if (error) throw new Error(error.message || "Could not upload promises.");
    },

    async pullChanges({ spaceId, sinceIso }) {
      let sQuery = client
        .from("sessions")
        .select("id, space_id, occurred_at, minutes, payload, updated_at, deleted_at")
        .eq("space_id", spaceId);
      let vQuery = client
        .from("vows")
        .select("id, space_id, session_id, who_side, done, text_payload, updated_at, deleted_at")
        .eq("space_id", spaceId);
      if (sinceIso) {
        sQuery = sQuery.gt("updated_at", sinceIso);
        vQuery = vQuery.gt("updated_at", sinceIso);
      }
      const [sRes, vRes] = await Promise.all([sQuery, vQuery]);
      if (sRes.error) throw new Error(sRes.error.message || "Could not fetch sessions.");
      if (vRes.error) throw new Error(vRes.error.message || "Could not fetch promises.");
      return { sessions: sRes.data || [], vows: vRes.data || [] };
    },

    async deleteMyAccount() {
      const { error } = await client.rpc("delete_my_account");
      if (error) throw new Error(error.message || "Could not delete server account.");
    },
  };
}
