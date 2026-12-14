import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { requireSupabaseUrl } from "@/lib/supabase/env";

let client: SupabaseClient | null = null;

/**
 * Серверний клієнт з service role (обходить RLS).
 * Не імпортувати в клієнтські компоненти.
 */
export function getSupabaseAdmin(): SupabaseClient {
  if (client) return client;

  const url = requireSupabaseUrl();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!key) {
    throw new Error("Відсутній SUPABASE_SERVICE_ROLE_KEY у змінних середовища");
  }

  client = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return client;
}
