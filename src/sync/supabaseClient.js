import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient } from "@supabase/supabase-js";
import { getSupabaseConfig, isSyncConfigured } from "./config.js";

let cached = null;

/**
 * Lazily constructs a Supabase client only when env vars are present.
 * Returns null cleanly when running in local-only mode.
 */
export function getSupabaseClient() {
  if (!isSyncConfigured()) return null;
  if (cached) return cached;
  const { url, anonKey } = getSupabaseConfig();
  cached = createClient(url, anonKey, {
    auth: {
      storage: AsyncStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  });
  return cached;
}
