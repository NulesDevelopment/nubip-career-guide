import { NextResponse } from "next/server";
import { requireFacultyEditor } from "@/lib/auth/admin";
import { treeToQuizNodeRows } from "@/lib/content/map";
import {
  fetchLastArchivedRevision,
  fetchQuizRevision,
  fetchQuizTreeByRevisionId,
} from "@/lib/content/repository";
import { revalidateFacultyContent } from "@/lib/content/revalidate";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

type Ctx = { params: Promise<{ slug: string }> };

/**
 * Відновлює попередню опубліковану версію:
 * - archived (остання) → копіюється в draft (замінює поточний draft)
 * - і одразу робиться published з цієї копії (або лише draft — за спекою «повернутись»)
 *
 * Реалізація: замінити draft вмістом останнього archived; published лишаємо,
 * адмін може знову опублікувати. Додатково опція restorePublished=true
 * одразу робить цю версію published.
 */
export async function POST(request: Request, context: Ctx) {
  const { slug } = await context.params;
  const gate = await requireFacultyEditor(slug, request);
  if (!gate.ok) {
    return NextResponse.json({ error: gate.error }, { status: gate.status });
  }

  let restorePublished = true;
  try {
    const body = await request.json();
    if (typeof body?.restorePublished === "boolean") {
      restorePublished = body.restorePublished;
    }
  } catch {
    /* empty body ok */
  }

  const archived = await fetchLastArchivedRevision(slug);
  if (!archived) {
    return NextResponse.json(
      { error: "Немає попередньої опублікованої версії (archived)" },
      { status: 404 },
    );
  }

  const tree = await fetchQuizTreeByRevisionId(
    archived.id,
    archived.start_node_id,
  );
  const admin = getSupabaseAdmin();
  const draft = await fetchQuizRevision(slug, "draft");
  if (!draft) {
    return NextResponse.json({ error: "Немає draft" }, { status: 404 });
  }

  await admin.from("quiz_nodes").delete().eq("revision_id", draft.id);
  const draftRows = treeToQuizNodeRows(draft.id, tree);
  if (draftRows.length) {
    const { error } = await admin.from("quiz_nodes").insert(draftRows);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
  }
  await admin
    .from("quiz_revisions")
    .update({
      start_node_id: tree.startId,
      label: `Відкат з ${archived.id}`,
    })
    .eq("id", draft.id);

  if (restorePublished) {
    const currentPub = await fetchQuizRevision(slug, "published");
    if (currentPub) {
      await admin
        .from("quiz_revisions")
        .update({ status: "archived" })
        .eq("id", currentPub.id);
    }

    const { data: newPub, error: pubErr } = await admin
      .from("quiz_revisions")
      .insert({
        faculty_slug: slug,
        status: "published",
        start_node_id: tree.startId,
        label: `Відкат до версії від ${archived.published_at ?? archived.created_at}`,
        published_at: new Date().toISOString(),
        created_by: gate.ctx.userId,
      })
      .select("*")
      .single();
    if (pubErr || !newPub) {
      return NextResponse.json(
        { error: pubErr?.message ?? "Не вдалося відновити published" },
        { status: 500 },
      );
    }
    const pubRows = treeToQuizNodeRows(newPub.id, tree);
    if (pubRows.length) {
      await admin.from("quiz_nodes").insert(pubRows);
    }
    revalidateFacultyContent(slug);
    return NextResponse.json({
      ok: true,
      restoredFrom: archived.id,
      publishedRevisionId: newPub.id,
    });
  }

  return NextResponse.json({ ok: true, restoredFrom: archived.id, draftOnly: true });
}
