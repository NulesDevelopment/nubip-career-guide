import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import {
  requireSupabaseAnonKey,
  requireSupabaseUrl,
} from "@/lib/supabase/env";

/** Supabase-клієнт із cookies сесії користувача (Server Components / Route Handlers). */
export async function createSupabaseServerClient() {
  const cookieStore = await cookies();

  return createServerClient(requireSupabaseUrl(), requireSupabaseAnonKey(), {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options),
          );
        } catch {
          // setAll з Server Component — ігноруємо, якщо proxy оновлює сесію.
        }
      },
    },
  });
}
