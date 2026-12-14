import type { Faculty, QuizTree } from "@/data/types";
import {
  assembleFaculty,
  facultyRowToInfo,
  quizNodesToTree,
  type DepartmentRow,
  type FacultyRow,
  type ProgramRow,
  type QuizNodeRow,
  type QuizRevisionRow,
} from "@/lib/content/map";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

export async function listFacultySlugsFromDb(): Promise<string[]> {
  const admin = getSupabaseAdmin();
  const { data, error } = await admin
    .from("faculties")
    .select("slug")
    .order("sort_order", { ascending: true });
  if (error) throw error;
  return (data ?? []).map((r) => r.slug as string);
}

export async function fetchFacultyBundle(
  slug: string,
  quizStatus: "published" | "draft" = "published",
): Promise<Faculty | null> {
  const admin = getSupabaseAdmin();

  const { data: facultyRow, error: fErr } = await admin
    .from("faculties")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();
  if (fErr) throw fErr;
  if (!facultyRow) return null;

  const [{ data: departments, error: dErr }, { data: programs, error: pErr }] =
    await Promise.all([
      admin
        .from("departments")
        .select("*")
        .eq("faculty_slug", slug)
        .order("sort_order", { ascending: true }),
      admin.from("programs").select("*").order("sort_order", { ascending: true }),
    ]);
  if (dErr) throw dErr;
  if (pErr) throw pErr;

  const deptRows = (departments ?? []) as DepartmentRow[];
  const deptIds = new Set(deptRows.map((d) => d.id));
  const programRows = ((programs ?? []) as ProgramRow[]).filter((p) =>
    deptIds.has(p.department_id),
  );

  const quiz = await fetchQuizTree(slug, quizStatus);
  return assembleFaculty(
    facultyRowToInfo(facultyRow as FacultyRow),
    deptRows,
    programRows,
    quiz ?? { startId: "q1", nodes: {} },
  );
}

export async function fetchQuizRevision(
  facultySlug: string,
  status: "published" | "draft" | "archived",
): Promise<QuizRevisionRow | null> {
  const admin = getSupabaseAdmin();
  const { data, error } = await admin
    .from("quiz_revisions")
    .select("*")
    .eq("faculty_slug", facultySlug)
    .eq("status", status)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return (data as QuizRevisionRow | null) ?? null;
}

export async function fetchQuizTree(
  facultySlug: string,
  status: "published" | "draft",
): Promise<QuizTree | null> {
  const revision = await fetchQuizRevision(facultySlug, status);
  if (!revision) return null;
  return fetchQuizTreeByRevisionId(revision.id, revision.start_node_id);
}

export async function fetchQuizTreeByRevisionId(
  revisionId: string,
  startNodeId: string,
): Promise<QuizTree> {
  const admin = getSupabaseAdmin();
  const { data, error } = await admin
    .from("quiz_nodes")
    .select("*")
    .eq("revision_id", revisionId);
  if (error) throw error;
  return quizNodesToTree(startNodeId, (data ?? []) as QuizNodeRow[]);
}

export async function listProgramsForFaculty(
  facultySlug: string,
): Promise<{ id: string; code: string; name: string }[]> {
  const admin = getSupabaseAdmin();
  const { data: departments, error: dErr } = await admin
    .from("departments")
    .select("id")
    .eq("faculty_slug", facultySlug);
  if (dErr) throw dErr;
  const deptIds = (departments ?? []).map((d) => d.id as string);
  if (deptIds.length === 0) return [];

  const { data: programs, error: pErr } = await admin
    .from("programs")
    .select("id, code, name, department_id")
    .in("department_id", deptIds)
    .order("sort_order");
  if (pErr) throw pErr;
  return (programs ?? []).map((p) => ({
    id: p.id as string,
    code: p.code as string,
    name: p.name as string,
  }));
}

export async function listProgramIdsForFaculty(
  facultySlug: string,
): Promise<Set<string>> {
  const programs = await listProgramsForFaculty(facultySlug);
  return new Set(programs.map((p) => p.id));
}

export async function fetchLastArchivedRevision(
  facultySlug: string,
): Promise<QuizRevisionRow | null> {
  const admin = getSupabaseAdmin();
  const { data, error } = await admin
    .from("quiz_revisions")
    .select("*")
    .eq("faculty_slug", facultySlug)
    .eq("status", "archived")
    .order("published_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return (data as QuizRevisionRow | null) ?? null;
}
