import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { getSupabaseAnonKey, getSupabaseUrl } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { AdminProfile, AdminRole } from "@/lib/supabase/types";

export type AuthAdminContext = {
  userId: string;
  email: string | undefined;
  profile: AdminProfile;
};

async function resolveAuthUser(request?: Request): Promise<{
  id: string;
  email?: string;
} | null> {
  const bearer = request?.headers
    .get("authorization")
    ?.replace(/^Bearer\s+/i, "")
    .trim();
  if (bearer) {
    const admin = getSupabaseAdmin();
    const { data, error } = await admin.auth.getUser(bearer);
    if (!error && data.user) {
      return { id: data.user.id, email: data.user.email };
    }
  }

  if (!isAdminAuthConfigured()) return null;
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  return { id: user.id, email: user.email };
}

/** Чи налаштовані публічні ключі для cookie-сесії адмінки. */
export function isAdminAuthConfigured(): boolean {
  return Boolean(getSupabaseUrl() && getSupabaseAnonKey());
}

/**
 * Повертає профіль поточного користувача або null, якщо не автентифікований / немає profiles.
 */
export async function getCurrentAdminProfile(
  request?: Request,
): Promise<AuthAdminContext | null> {
  try {
    const user = await resolveAuthUser(request);
    if (!user) return null;

    const admin = getSupabaseAdmin();
    const { data: profile, error } = await admin
      .from("profiles")
      .select("id, role, faculty_slug, created_at")
      .eq("id", user.id)
      .maybeSingle();

    if (error || !profile) return null;

    return {
      userId: user.id,
      email: user.email,
      profile: profile as AdminProfile,
    };
  } catch (error) {
    console.error("getCurrentAdminProfile:", error);
    return null;
  }
}

/**
 * Для API: вимагає сесію + роль super_admin.
 * Повертає { ok: false, status, error } або { ok: true, ctx }.
 */
export async function requireSuperAdmin(
  request?: Request,
): Promise<
  | { ok: true; ctx: AuthAdminContext }
  | { ok: false; status: 401 | 403; error: string }
> {
  const ctx = await getCurrentAdminProfile(request);
  if (!ctx) {
    return { ok: false, status: 401, error: "Потрібен вхід в адмінку" };
  }
  if (ctx.profile.role !== "super_admin") {
    return {
      ok: false,
      status: 403,
      error: "Доступ лише для super_admin",
    };
  }
  return { ok: true, ctx };
}

export function isAdminRole(value: unknown): value is AdminRole {
  return value === "super_admin" || value === "faculty_admin";
}

/**
 * Автентифікований адмін із правом на конкретний факультет
 * (super_admin — будь-який; faculty_admin — лише свій).
 */
export async function requireFacultyEditor(
  facultySlug: string,
  request?: Request,
): Promise<
  | { ok: true; ctx: AuthAdminContext }
  | { ok: false; status: 401 | 403; error: string }
> {
  const ctx = await getCurrentAdminProfile(request);
  if (!ctx) {
    return { ok: false, status: 401, error: "Потрібен вхід в адмінку" };
  }
  if (ctx.profile.role === "super_admin") {
    return { ok: true, ctx };
  }
  if (
    ctx.profile.role === "faculty_admin" &&
    ctx.profile.faculty_slug === facultySlug
  ) {
    return { ok: true, ctx };
  }
  return {
    ok: false,
    status: 403,
    error: "Немає права редагувати цей факультет",
  };
}
