/** URL проєкту (серверний або публічний). */
export function getSupabaseUrl(): string | null {
  const url =
    process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL ?? "";
  return url || null;
}

/**
 * Публічний ключ для браузерної сесії (anon / publishable).
 * Не плутати з SUPABASE_SERVICE_ROLE_KEY.
 */
export function getSupabaseAnonKey(): string | null {
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
    "";
  return key || null;
}

export function requireSupabaseUrl(): string {
  const url = getSupabaseUrl();
  if (!url) {
    throw new Error(
      "Відсутній NEXT_PUBLIC_SUPABASE_URL (або SUPABASE_URL) у змінних середовища",
    );
  }
  return url;
}

export function requireSupabaseAnonKey(): string {
  const key = getSupabaseAnonKey();
  if (!key) {
    throw new Error(
      "Відсутній NEXT_PUBLIC_SUPABASE_ANON_KEY (або NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY)",
    );
  }
  return key;
}
