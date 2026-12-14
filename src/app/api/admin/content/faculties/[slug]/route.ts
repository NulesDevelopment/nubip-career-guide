import { NextResponse } from "next/server";
import { z } from "zod";
import { requireFacultyEditor } from "@/lib/auth/admin";
import { revalidateFacultyContent } from "@/lib/content/revalidate";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

type Ctx = { params: Promise<{ slug: string }> };

const patchSchema = z.object({
  name: z.string().min(1).optional(),
  shortName: z.string().min(1).optional(),
  description: z.string().optional(),
  dean: z.string().optional(),
  foundedNote: z.string().optional(),
  scale: z.string().optional(),
  alumni: z.string().optional(),
  researchAreas: z.string().optional(),
  facilities: z.string().optional(),
  mobility: z.string().optional(),
  contacts: z
    .object({
      address: z.string(),
      phones: z.array(z.string()),
      email: z.string(),
      social: z.array(z.object({ label: z.string(), href: z.string() })),
    })
    .optional(),
  applicantLinks: z
    .array(z.object({ label: z.string(), href: z.string() }))
    .optional(),
});

export async function GET(request: Request, context: Ctx) {
  const { slug } = await context.params;
  const gate = await requireFacultyEditor(slug, request);
  if (!gate.ok) {
    return NextResponse.json({ error: gate.error }, { status: gate.status });
  }

  const admin = getSupabaseAdmin();
  const { data: faculty, error } = await admin
    .from("faculties")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  if (!faculty) {
    return NextResponse.json({ error: "Не знайдено" }, { status: 404 });
  }

  const { data: departments } = await admin
    .from("departments")
    .select("id, name, description, sort_order")
    .eq("faculty_slug", slug)
    .order("sort_order");

  return NextResponse.json({ faculty, departments: departments ?? [] });
}

export async function PATCH(request: Request, context: Ctx) {
  const { slug } = await context.params;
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

  const d = parsed.data;
  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (d.name != null) patch.name = d.name;
  if (d.shortName != null) patch.short_name = d.shortName;
  if (d.description != null) patch.description = d.description;
  if (d.dean != null) patch.dean = d.dean;
  if (d.foundedNote != null) patch.founded_note = d.foundedNote;
  if (d.scale != null) patch.scale = d.scale;
  if (d.alumni != null) patch.alumni = d.alumni;
  if (d.researchAreas != null) patch.research_areas = d.researchAreas;
  if (d.facilities != null) patch.facilities = d.facilities;
  if (d.mobility != null) patch.mobility = d.mobility;
  if (d.contacts != null) patch.contacts = d.contacts;
  if (d.applicantLinks != null) patch.applicant_links = d.applicantLinks;

  const admin = getSupabaseAdmin();
  const { error } = await admin.from("faculties").update(patch).eq("slug", slug);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  revalidateFacultyContent(slug);
  return NextResponse.json({ ok: true });
}
