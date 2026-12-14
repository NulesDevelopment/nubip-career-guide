"use client";

import { createBrowserClient } from "@supabase/ssr";
import {
  requireSupabaseAnonKey,
  requireSupabaseUrl,
} from "@/lib/supabase/env";

/** Браузерний клієнт для логіну / set-password. */
export function createSupabaseBrowserClient() {
  return createBrowserClient(requireSupabaseUrl(), requireSupabaseAnonKey());
}
