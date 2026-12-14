import { NextResponse } from "next/server";
import { z } from "zod";
import { requireFacultyEditor } from "@/lib/auth/admin";
import { revalidateFacultyContent } from "@/lib/content/revalidate";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

type Ctx = { params: Promise<{ slug: string; id: string }> };

const programSchema = z.object({
  id: z.string().min(1),
  code: z.string().min(1),
  name: z.string().min(1),
  anchor: z.string().min(1),
  specialtyTitle: z.string().nullable().optional(),
  qualification: z.string().nullable().optional(),
  guarantor: z.string().nullable().optional(),
  shortDescription: z.string(),
  sections: z.object({
    overview: z.string(),
    advantages: z.string(),
    career: z.string(),
    curriculum: z.string(),
  }),
  sortOrder: z.number().int().optional(),
});

const patchSchema = z.object({
  name: z.string().min(1).optional(),
  description: z.string().optional(),
  programs: z.array(programSchema).optional(),
});

export async function GET(request: Request, context: Ctx) {
  const { slug, id } = await context.params;
  const gate = await requireFacultyEditor(slug, request);
  if (!gate.ok) {
    return NextResponse.json({ error: gate.error }, { status: gate.status });
  }

  const admin = getSupabaseAdmin();
  const { data: department, error } = await admin
    .from("departments")
    .select("*")
    .eq("id", id)
    .eq("faculty_slug", slug)
    .maybeSingle();
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  if (!department) {
    return NextResponse.json({ error: "Не знайдено" }, { status: 404 });
  }

  const { data: programs } = await admin
    .from("programs")
    .select("*")
    .eq("department_id", id)
    .order("sort_order");

  return NextResponse.json({ department, programs: programs ?? [] });
}

export async function PATCH(request: Request, context: Ctx) {
  const { slug, id } = await context.params;
  const gate = await requireFacultyEditor(slug, request);
  if (!gate.ok) {
    return NextResponse.json({ error: gate.error }, { status: gate.status });
  }

  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ error: "Некоректний JSON" }, { status: 400 });
  }

  const parsed = patchSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Некоректні дані" },
      { status: 400 },
    );
  }

  const admin = getSupabaseAdmin();
  const { data: existing } = await admin
    .from("departments")
    .select("id")
    .eq("id", id)
    .eq("faculty_slug", slug)
    .maybeSingle();
  if (!existing) {
    return NextResponse.json({ error: "Не знайдено" }, { status: 404 });
  }

  const d = parsed.data;
  if (d.name != null || d.description != null) {
    const { error } = await admin
      .from("departments")
      .update({
        ...(d.name != null ? { name: d.name } : {}),
        ...(d.description != null ? { description: d.description } : {}),
        updated_at: new Date().toISOString(),
      })
      .eq("id", id);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
  }

  if (d.programs) {
    for (const [i, p] of d.programs.entries()) {
      const { error } = await admin.from("programs").upsert({
        id: p.id,
        department_id: id,
        code: p.code,
        name: p.name,
        anchor: p.anchor,
        specialty_title: p.specialtyTitle ?? null,
        qualification: p.qualification ?? null,
        guarantor: p.guarantor ?? null,
        short_description: p.shortDescription,
        sections: p.sections,
        sort_order: p.sortOrder ?? i,
        updated_at: new Date().toISOString(),
      });
      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
    }
  }

  revalidateFacultyContent(slug);
  return NextResponse.json({ ok: true });
}
