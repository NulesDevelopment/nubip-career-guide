import { NextResponse } from "next/server";
import { z } from "zod";
import { requireFacultyEditor } from "@/lib/auth/admin";
import { treeToQuizNodeRows } from "@/lib/content/map";
import {
  fetchQuizRevision,
  fetchQuizTree,
  listProgramsForFaculty,
} from "@/lib/content/repository";
import { cloneTreeWithNewIds } from "@/lib/quiz-tree-helpers";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

type Ctx = { params: Promise<{ slug: string }> };

const bodySchema = z.object({
  sourceFacultySlug: z.string().min(1),
  preferPublished: z.boolean().optional().default(true),
});

/**
 * Дублює структуру опитувальника source → draft поточного факультету [slug].
 * Нові UUID вузлів; programIds → перша програма цільового факультету.
 */
export async function POST(request: Request, context: Ctx) {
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

  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Некоректні дані" },
      { status: 400 },
    );
  }

  const { sourceFacultySlug, preferPublished } = parsed.data;
  if (sourceFacultySlug === slug) {
    return NextResponse.json(
      { error: "Джерело й ціль не можуть збігатися" },
      { status: 400 },
    );
  }

  let sourceTree = preferPublished
    ? await fetchQuizTree(sourceFacultySlug, "published")
    : null;
  if (!sourceTree) {
    sourceTree = await fetchQuizTree(sourceFacultySlug, "draft");
  }
  if (!sourceTree || Object.keys(sourceTree.nodes).length === 0) {
    return NextResponse.json(
      { error: "Немає опитувальника-джерела" },
      { status: 404 },
    );
  }

  const targetPrograms = await listProgramsForFaculty(slug);
  const defaultProgramId = targetPrograms[0]?.id ?? "";
  const cloned = cloneTreeWithNewIds(sourceTree, defaultProgramId);

  const draft = await fetchQuizRevision(slug, "draft");
  if (!draft) {
    return NextResponse.json(
      { error: "Немає draft у цільового факультету. Спочатку seed." },
      { status: 404 },
    );
  }

  const admin = getSupabaseAdmin();
  await admin.from("quiz_nodes").delete().eq("revision_id", draft.id);
  const rows = treeToQuizNodeRows(draft.id, cloned);
  if (rows.length) {
    const { error } = await admin.from("quiz_nodes").insert(rows);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
  }
  await admin
    .from("quiz_revisions")
    .update({
      start_node_id: cloned.startId,
      label: `Клон з ${sourceFacultySlug}`,
    })
    .eq("id", draft.id);

  return NextResponse.json({
    ok: true,
    tree: cloned,
    note: "Структуру скопійовано. Перевірте тексти й прив'язки програм у результатах.",
  });
}
