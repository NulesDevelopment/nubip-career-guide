import { NextResponse } from "next/server";
import { isAdminAuthConfigured } from "@/lib/auth/admin";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { AdminProfile } from "@/lib/supabase/types";

async function resolveUserId(request: Request): Promise<{
  userId: string;
  email?: string;
} | null> {
  const authHeader = request.headers.get("authorization");
  const bearer = authHeader?.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : null;

  if (bearer) {
    const admin = getSupabaseAdmin();
    const { data, error } = await admin.auth.getUser(bearer);
    if (!error && data.user) {
      return { userId: data.user.id, email: data.user.email };
    }
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  return { userId: user.id, email: user.email };
}

export async function GET(request: Request) {
  if (!isAdminAuthConfigured()) {
    return NextResponse.json(
      {
        error: "Не налаштовано NEXT_PUBLIC_SUPABASE_ANON_KEY",
        code: "no_config",
      },
      { status: 503 },
    );
  }

  let authUser: { userId: string; email?: string } | null = null;
  try {
    authUser = await resolveUserId(request);
  } catch (error) {
    console.error("/api/admin/me auth:", error);
    return NextResponse.json(
      { error: "Помилка перевірки сесії", code: "auth_error" },
      { status: 500 },
    );
  }

  if (!authUser) {
    return NextResponse.json(
      { error: "Немає сесії. Увійдіть знову.", code: "no_session" },
      { status: 401 },
    );
  }

  try {
    const admin = getSupabaseAdmin();
    const { data: profile, error } = await admin
      .from("profiles")
      .select("id, role, faculty_slug, created_at")
      .eq("id", authUser.userId)
      .maybeSingle();

    if (error) {
      console.error("/api/admin/me profile:", error);
      const needsGrant = error.code === "42501";
      return NextResponse.json(
        {
          error: needsGrant
            ? "Немає GRANT на profiles для service_role. У SQL Editor виконайте: grant all on table public.profiles to service_role;"
            : "Не вдалося прочитати profiles",
          code: "profile_error",
          detail: error.message,
        },
        { status: 500 },
      );
    }

    if (!profile) {
      return NextResponse.json(
        {
          error:
            "Профіль адміна не знайдено в profiles. Додайте рядок у SQL Editor.",
          code: "no_profile",
          userId: authUser.userId,
          email: authUser.email,
        },
        { status: 403 },
      );
    }

    const p = profile as AdminProfile;
    return NextResponse.json({
      id: p.id,
      email: authUser.email,
      role: p.role,
      faculty_slug: p.faculty_slug,
    });
  } catch (error) {
    console.error("/api/admin/me:", error);
    return NextResponse.json(
      { error: "Помилка сервера", code: "server_error" },
      { status: 500 },
    );
  }
}
