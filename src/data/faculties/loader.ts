import { readdir } from "node:fs/promises";
import path from "node:path";
import { cacheLife, cacheTag } from "next/cache";
import type {
  Department,
  Faculty,
  FacultyInfo,
  Program,
  ProgramRef,
  QuizResultNode,
  QuizTree,
} from "@/data/types";
import {
  fetchFacultyBundle,
  listFacultySlugsFromDb,
} from "@/lib/content/repository";

const FACULTIES_DIR = path.join(process.cwd(), "src/data/faculties");

async function listFacultySlugsFromFiles(): Promise<string[]> {
  try {
    const entries = await readdir(FACULTIES_DIR, { withFileTypes: true });
    return entries
      .filter((e) => e.isDirectory())
      .map((e) => e.name)
      .sort();
  } catch {
    return [];
  }
}

async function importFacultyModule(slug: string): Promise<Faculty> {
  const [facultyMod, departmentsMod, quizMod] = await Promise.all([
    import(`./${slug}/faculty`),
    import(`./${slug}/departments`),
    import(`./${slug}/quiz`),
  ]);
  const info = facultyMod.default as FacultyInfo;
  return {
    info,
    departments: departmentsMod.default as Department[],
    quiz: quizMod.default as QuizTree,
  };
}

/**
 * Slug-и: спочатку Supabase, якщо порожньо/помилка — локальні папки (fallback до seed).
 */
export async function getFacultySlugs(): Promise<string[]> {
  "use cache";
  cacheLife("max");
  cacheTag("faculties");

  try {
    const fromDb = await listFacultySlugsFromDb();
    if (fromDb.length > 0) return fromDb;
  } catch (error) {
    console.error("getFacultySlugs DB:", error);
  }

  const fromFiles = await listFacultySlugsFromFiles();
  if (fromFiles.length === 0) {
    // Cache Components вимагає ≥1 результат у generateStaticParams
    return ["it"];
  }
  return fromFiles;
}

export function findProgramRef(
  faculty: Faculty,
  programId: string,
): ProgramRef | null {
  for (const department of faculty.departments) {
    const program = department.programs.find((p) => p.id === programId);
    if (program) return { department, program };
  }
  return null;
}

export function programHref(facultySlug: string, ref: ProgramRef): string {
  const base = `/faculties/${facultySlug}/departments/${ref.department.id}`;
  if (ref.department.programs.length > 1) {
    return `${base}#${ref.program.anchor}`;
  }
  return base;
}

export async function getFaculty(
  slug: string,
  options?: { quiz?: "published" | "draft" },
): Promise<Faculty | null> {
  "use cache";
  cacheLife("max");
  cacheTag("faculties", `faculty:${slug}`);

  try {
    const fromDb = await fetchFacultyBundle(
      slug,
      options?.quiz ?? "published",
    );
    if (fromDb) return fromDb;
  } catch (error) {
    console.error(`getFaculty DB "${slug}":`, error);
  }

  try {
    return await importFacultyModule(slug);
  } catch (error) {
    console.error(`getFaculty files "${slug}":`, error);
    return null;
  }
}

/** Чернетка опитувальника (без кешу опублікованого сайту). */
export async function getFacultyDraft(slug: string): Promise<Faculty | null> {
  try {
    const fromDb = await fetchFacultyBundle(slug, "draft");
    if (fromDb) return fromDb;
  } catch (error) {
    console.error(`getFacultyDraft "${slug}":`, error);
  }
  try {
    return await importFacultyModule(slug);
  } catch {
    return null;
  }
}

export async function getAllFaculties(): Promise<Faculty[]> {
  "use cache";
  cacheLife("max");
  cacheTag("faculties");

  const slugs = await getFacultySlugs();
  const faculties = await Promise.all(slugs.map((slug) => getFaculty(slug)));
  return faculties.filter((f): f is Faculty => f !== null);
}

export async function getDepartment(
  facultySlug: string,
  departmentId: string,
): Promise<{ faculty: Faculty; department: Department } | null> {
  "use cache";
  cacheLife("max");
  cacheTag("faculties", `faculty:${facultySlug}`);

  const faculty = await getFaculty(facultySlug);
  if (!faculty) return null;
  const department = faculty.departments.find((d) => d.id === departmentId);
  if (!department) return null;
  return { faculty, department };
}

export async function resolveQuizResult(
  facultySlug: string,
  resultNodeId: string,
  options?: { quiz?: "published" | "draft" },
): Promise<{
  faculty: Faculty;
  resultNode: QuizResultNode;
  programs: Program[];
  programRefs: ProgramRef[];
  departmentIds: string[];
} | null> {
  const faculty =
    options?.quiz === "draft"
      ? await getFacultyDraft(facultySlug)
      : await getFaculty(facultySlug);
  if (!faculty) return null;

  const node = faculty.quiz.nodes[resultNodeId];
  if (!node || node.type !== "result") return null;

  const programRefs = node.programIds
    .map((id) => findProgramRef(faculty, id))
    .filter((r): r is ProgramRef => r !== null);

  if (programRefs.length === 0) return null;

  const programs = programRefs.map((r) => r.program);
  const departmentIds = [
    ...new Set(programRefs.map((r) => r.department.id)),
  ];

  return { faculty, resultNode: node, programs, programRefs, departmentIds };
}

export type { QuizTree };
