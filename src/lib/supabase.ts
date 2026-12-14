import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export type QuizSubmissionInsert = {
  faculty_slug: string;
  program_ids: string[];
  department_ids: string[];
  email: string;
  first_name: string;
  last_name: string;
  result_node_id: string;
  answer_path: unknown;
};

let client: SupabaseClient | null = null;

/**
 * Серверний клієнт Supabase з service role (обходить RLS для запису проходжень).
 * Не імпортувати в клієнтські компоненти.
 */
export function getSupabaseAdmin(): SupabaseClient {
  if (client) return client;

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) {
    throw new Error(
      "Відсутні SUPABASE_URL або SUPABASE_SERVICE_ROLE_KEY у змінних середовища",
    );
  }

  client = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return client;
}
