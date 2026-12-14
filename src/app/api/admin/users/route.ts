import { NextResponse } from "next/server";
import { z } from "zod";
import { getFacultySlugs } from "@/data/faculties/loader";
import { isAdminRole, requireSuperAdmin } from "@/lib/auth/admin";
import { getSiteOrigin } from "@/lib/email";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import type { AdminUserRow } from "@/lib/supabase/types";

export async function GET() {
  const gate = await requireSuperAdmin();
  if (!gate.ok) {
    return NextResponse.json({ error: gate.error }, { status: gate.status });
  }

  const admin = getSupabaseAdmin();
  const { data: profiles, error: profilesError } = await admin
    .from("profiles")
    .select("id, role, faculty_slug, created_at")
    .order("created_at", { ascending: true });

  if (profilesError) {
    console.error("List profiles error:", profilesError);
    return NextResponse.json(
      { error: "Не вдалося завантажити профілі" },
      { status: 500 },
    );
  }

  const { data: listData, error: listError } =
    await admin.auth.admin.listUsers({ perPage: 200, page: 1 });

  if (listError) {
    console.error("List auth users error:", listError);
    return NextResponse.json(
      { error: "Не вдалося завантажити користувачів Auth" },
      { status: 500 },
    );
  }

  const emailById = new Map(
    (listData.users ?? []).map((u) => [u.id, u.email ?? ""]),
  );

  const users: AdminUserRow[] = (profiles ?? []).map((p) => ({
    id: p.id as string,
    role: p.role as AdminUserRow["role"],
    faculty_slug: (p.faculty_slug as string | null) ?? null,
    created_at: p.created_at as string,
    email: emailById.get(p.id as string) || "(немає email)",
  }));

  return NextResponse.json({ users });
}

const createSchema = z
  .object({
    email: z.string().email("Некоректний email"),
    role: z.enum(["super_admin", "faculty_admin"]),
    facultySlug: z.string().nullable().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.role === "faculty_admin" && !data.facultySlug) {
      ctx.addIssue({
        code: "custom",
        message: "Для faculty_admin потрібен факультет",
        path: ["facultySlug"],
      });
    }
    if (data.role === "super_admin" && data.facultySlug) {
      ctx.addIssue({
        code: "custom",
        message: "У super_admin не має бути факультету",
        path: ["facultySlug"],
      });
    }
  });

export async function POST(request: Request) {
  const gate = await requireSuperAdmin();
  if (!gate.ok) {
    return NextResponse.json({ error: gate.error }, { status: gate.status });
  }

  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ error: "Некоректний JSON" }, { status: 400 });
  }

  const parsed = createSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Некоректні дані" },
      { status: 400 },
    );
  }

  const { email, role } = parsed.data;
  const facultySlug =
    role === "faculty_admin" ? (parsed.data.facultySlug ?? null) : null;

  if (role === "faculty_admin" && facultySlug) {
    const slugs = await getFacultySlugs();
    if (!slugs.includes(facultySlug)) {
      return NextResponse.json(
        { error: `Невідомий факультет: ${facultySlug}` },
        { status: 400 },
      );
    }
  }

  if (!isAdminRole(role)) {
    return NextResponse.json({ error: "Невідома роль" }, { status: 400 });
  }

  const admin = getSupabaseAdmin();
  const siteOrigin = getSiteOrigin(new URL(request.url).origin);
  const redirectTo = `${siteOrigin}/admin/auth/callback?next=/admin/set-password`;

  const { data: invited, error: inviteError } =
    await admin.auth.admin.inviteUserByEmail(email, { redirectTo });

  if (inviteError || !invited.user) {
    console.error("inviteUserByEmail error:", inviteError);
    return NextResponse.json(
      {
        error:
          inviteError?.message ??
          "Не вдалося надіслати запрошення. Перевірте Auth / SMTP у Supabase.",
      },
      { status: 400 },
    );
  }

  const userId = invited.user.id;
  const { error: profileError } = await admin.from("profiles").insert({
    id: userId,
    role,
    faculty_slug: facultySlug,
  });

  if (profileError) {
    console.error("profiles insert error:", profileError);
    await admin.auth.admin.deleteUser(userId);
    return NextResponse.json(
      {
        error:
          profileError.message.includes("duplicate") ||
          profileError.code === "23505"
            ? "Користувач із цим email уже має профіль"
            : "Не вдалося створити профіль адміна",
      },
      { status: 400 },
    );
  }

  return NextResponse.json({
    ok: true,
    user: {
      id: userId,
      email,
      role,
      faculty_slug: facultySlug,
    },
  });
}
