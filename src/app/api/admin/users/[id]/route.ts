import { NextResponse } from "next/server";
import { z } from "zod";
import { getFacultySlugs } from "@/data/faculties/loader";
import { requireSuperAdmin } from "@/lib/auth/admin";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

type RouteContext = { params: Promise<{ id: string }> };

const updateSchema = z
  .object({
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

export async function PATCH(request: Request, context: RouteContext) {
  const gate = await requireSuperAdmin();
  if (!gate.ok) {
    return NextResponse.json({ error: gate.error }, { status: gate.status });
  }

  const { id } = await context.params;
  if (!id) {
    return NextResponse.json({ error: "Немає id" }, { status: 400 });
  }

  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ error: "Некоректний JSON" }, { status: 400 });
  }

  const parsed = updateSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Некоректні дані" },
      { status: 400 },
    );
  }

  const { role } = parsed.data;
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

  const admin = getSupabaseAdmin();

  if (
    id === gate.ctx.userId &&
    role !== "super_admin"
  ) {
    return NextResponse.json(
      { error: "Не можна забрати собі роль super_admin" },
      { status: 400 },
    );
  }

  if (role !== "super_admin") {
    const { count, error: countError } = await admin
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("role", "super_admin");

    if (countError) {
      return NextResponse.json(
        { error: "Не вдалося перевірити super_admin" },
        { status: 500 },
      );
    }

    const { data: current } = await admin
      .from("profiles")
      .select("role")
      .eq("id", id)
      .maybeSingle();

    if (current?.role === "super_admin" && (count ?? 0) <= 1) {
      return NextResponse.json(
        { error: "Не можна змінити роль останнього super_admin" },
        { status: 400 },
      );
    }
  }

  const { error } = await admin
    .from("profiles")
    .update({ role, faculty_slug: facultySlug })
    .eq("id", id);

  if (error) {
    console.error("profiles update error:", error);
    return NextResponse.json(
      { error: error.message || "Не вдалося оновити профіль" },
      { status: 400 },
    );
  }

  return NextResponse.json({ ok: true });
}

export async function DELETE(_request: Request, context: RouteContext) {
  const gate = await requireSuperAdmin();
  if (!gate.ok) {
    return NextResponse.json({ error: gate.error }, { status: gate.status });
  }

  const { id } = await context.params;
  if (!id) {
    return NextResponse.json({ error: "Немає id" }, { status: 400 });
  }

  if (id === gate.ctx.userId) {
    return NextResponse.json(
      { error: "Не можна видалити власний доступ" },
      { status: 400 },
    );
  }

  const admin = getSupabaseAdmin();

  const { data: target } = await admin
    .from("profiles")
    .select("role")
    .eq("id", id)
    .maybeSingle();

  if (target?.role === "super_admin") {
    const { count } = await admin
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("role", "super_admin");

    if ((count ?? 0) <= 1) {
      return NextResponse.json(
        { error: "Не можна видалити останнього super_admin" },
        { status: 400 },
      );
    }
  }

  const { error } = await admin.auth.admin.deleteUser(id);
  if (error) {
    console.error("deleteUser error:", error);
    return NextResponse.json(
      { error: error.message || "Не вдалося видалити користувача" },
      { status: 400 },
    );
  }

  return NextResponse.json({ ok: true });
}
