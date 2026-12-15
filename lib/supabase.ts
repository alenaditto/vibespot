import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Optional Supabase wiring. The MVP does not call this on the happy path:
 * all screens run from local demo data in localStorage.
 *
 * When both env vars are set, getSupabase() returns a client for Auth,
 * Postgres, and Realtime. Apply supabase/schema.sql first.
 *
 * Later, a chat can subscribe without a paid add-on:
 *   const supabase = getSupabase()
 *   supabase?.channel(`chat:${chatId}`)
 *     .on('postgres_changes', {
 *       event: 'INSERT', schema: 'public', table: 'chat_messages',
 *       filter: `chat_id=eq.${chatId}`,
 *     }, () => reload())
 *     .subscribe()
 *
 * Do not use the service role in the client. Birthday reservations stay
 * invisible to the host only while the anon key and RLS are in force.
 */
export const supabaseConfigured = Boolean(
  process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
);

let cached: SupabaseClient | null | undefined;

export function getSupabase(): SupabaseClient | null {
  if (cached !== undefined) return cached;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    cached = null;
    return null;
  }
  cached = createClient(url, key, {
    auth: { persistSession: true, autoRefreshToken: true },
    realtime: { params: { eventsPerSecond: 8 } },
  });
  return cached;
}
