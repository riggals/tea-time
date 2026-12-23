/**
 * Supabase backend configuration read strictly from Expo public env vars.
 * Never commit real keys here. See .env.example and supabase/SETUP-SYNC.md.
 *
 * NOTE: Expo/Metro statically inlines ONLY direct literal accesses like
 * `process.env.EXPO_PUBLIC_SUPABASE_URL`. Do not alias `process.env` into a
 * local variable for the default path, or web/native release bundles will see
 * empty strings!
 */

export function getSupabaseConfig(env) {
  if (env) {
    return {
      url: String(env.EXPO_PUBLIC_SUPABASE_URL || "").trim(),
      anonKey: String(env.EXPO_PUBLIC_SUPABASE_ANON_KEY || "").trim(),
    };
  }
  const url = String(process.env.EXPO_PUBLIC_SUPABASE_URL || "").trim();
  const anonKey = String(process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || "").trim();
  return { url, anonKey };
}

export function isSyncConfigured(env) {
  const { url, anonKey } = getSupabaseConfig(env);
  return !!(url && anonKey && /^https:\/\//.test(url));
}
