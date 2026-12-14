import { NextResponse } from "next/server";
import { z } from "zod";
import { requireFacultyEditor } from "@/lib/auth/admin";
import { treeToQuizNodeRows } from "@/lib/content/map";
import {
  fetchQuizRevision,
  fetchQuizTreeByRevisionId,
  listProgramIdsForFaculty,
  listProgramsForFaculty,
} from "@/lib/content/repository";
import { validateQuizTree } from "@/lib/quiz-validate";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import type { QuizTree } from "@/data/types";

type Ctx = { params: Promise<{ slug: string }> };

const treeSchema = z.object({
  startId: z.string().min(1),
  nodes: z.record(z.string(), z.any()),
});

export async function GET(request: Request, context: Ctx) {
  const { slug } = await context.params;
  const gate = await requireFacultyEditor(slug, request);
  if (!gate.ok) {
    return NextResponse.json({ error: gate.error }, { status: gate.status });
  }

  const draft = await fetchQuizRevision(slug, "draft");
  const published = await fetchQuizRevision(slug, "published");
  if (!draft) {
    return NextResponse.json(
      { error: "Немає draft-ревізії. Запустіть seed:content." },
      { status: 404 },
    );
  }

  const tree = await fetchQuizTreeByRevisionId(draft.id, draft.start_node_id);
  const programs = await listProgramsForFaculty(slug);
  const programIds = new Set(programs.map((p) => p.id));
  const validation = validateQuizTree(tree, programIds, { expectDepth: null });

  return NextResponse.json({
    draftRevisionId: draft.id,
    publishedRevisionId: published?.id ?? null,
    publishedAt: published?.published_at ?? null,
    tree,
    validation,
    programs,
    programIds: programs.map((p) => p.id),
  });
}

export async function PUT(request: Request, context: Ctx) {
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

  const parsed = treeSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Некоректне дерево" }, { status: 400 });
  }

  const tree = parsed.data as QuizTree;
  // normalize node.id
  for (const [id, node] of Object.entries(tree.nodes)) {
    if (node && typeof node === "object") {
      (node as { id: string }).id = id;
    }
  }

  const draft = await fetchQuizRevision(slug, "draft");
  if (!draft) {
    return NextResponse.json({ error: "Немає draft" }, { status: 404 });
  }

  const admin = getSupabaseAdmin();
  await admin.from("quiz_nodes").delete().eq("revision_id", draft.id);

  const rows = treeToQuizNodeRows(draft.id, tree);
  if (rows.length) {
    const { error } = await admin.from("quiz_nodes").insert(rows);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
  }

  const { error: revErr } = await admin
    .from("quiz_revisions")
    .update({ start_node_id: tree.startId })
    .eq("id", draft.id);
  if (revErr) {
    return NextResponse.json({ error: revErr.message }, { status: 500 });
  }

  const programIds = await listProgramIdsForFaculty(slug);
  const validation = validateQuizTree(tree, programIds, { expectDepth: null });

  return NextResponse.json({ ok: true, validation });
}
