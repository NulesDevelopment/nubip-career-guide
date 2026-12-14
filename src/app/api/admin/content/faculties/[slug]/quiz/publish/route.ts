import { NextResponse } from "next/server";
import { requireFacultyEditor } from "@/lib/auth/admin";
import { treeToQuizNodeRows } from "@/lib/content/map";
import {
  fetchQuizRevision,
  fetchQuizTreeByRevisionId,
  listProgramIdsForFaculty,
} from "@/lib/content/repository";
import { revalidateFacultyContent } from "@/lib/content/revalidate";
import { validateQuizTree } from "@/lib/quiz-validate";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

type Ctx = { params: Promise<{ slug: string }> };

export async function POST(request: Request, context: Ctx) {
  const { slug } = await context.params;
  const gate = await requireFacultyEditor(slug, request);
  if (!gate.ok) {
    return NextResponse.json({ error: gate.error }, { status: gate.status });
  }

  const draft = await fetchQuizRevision(slug, "draft");
  if (!draft) {
    return NextResponse.json({ error: "Немає draft" }, { status: 404 });
  }

  const tree = await fetchQuizTreeByRevisionId(draft.id, draft.start_node_id);
  const programIds = await listProgramIdsForFaculty(slug);
  const validation = validateQuizTree(tree, programIds, { expectDepth: null });

  if (!validation.ok) {
    return NextResponse.json(
      {
        error: "Публікацію заблоковано: дерево невалідне",
        validation,
      },
      { status: 400 },
    );
  }

  const admin = getSupabaseAdmin();
  const published = await fetchQuizRevision(slug, "published");

  // Поточний published → archived
  if (published) {
    const { error } = await admin
      .from("quiz_revisions")
      .update({ status: "archived" })
      .eq("id", published.id);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
  }

  // Новий published = копія draft
  const { data: newPubRows, error: insErr } = await admin
    .from("quiz_revisions")
    .insert({
      faculty_slug: slug,
      status: "published",
      start_node_id: tree.startId,
      label: `Опубліковано ${new Date().toISOString()}`,
      published_at: new Date().toISOString(),
      created_by: gate.ctx.userId,
    })
    .select("*")
    .single();
  if (insErr || !newPubRows) {
    return NextResponse.json(
      { error: insErr?.message ?? "Не вдалося створити published" },
      { status: 500 },
    );
  }

  const rows = treeToQuizNodeRows(newPubRows.id, tree);
  if (rows.length) {
    const { error } = await admin.from("quiz_nodes").insert(rows);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
  }

  revalidateFacultyContent(slug);
  return NextResponse.json({
    ok: true,
    publishedRevisionId: newPubRows.id,
    validation,
  });
}
