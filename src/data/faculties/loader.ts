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

const FACULTIES_DIR = path.join(process.cwd(), "src/data/faculties");

/**
 * Сканує src/data/faculties/ і повертає slug-и підпапок.
 * Новий факультет = папка з faculty.ts, departments.ts, quiz.ts.
 */
export async function getFacultySlugs(): Promise<string[]> {
  "use cache";
  cacheLife("max");
  cacheTag("faculties");

  const entries = await readdir(FACULTIES_DIR, { withFileTypes: true });
  return entries
    .filter((e) => e.isDirectory())
    .map((e) => e.name)
    .sort();
}

async function importFacultyModule(slug: string): Promise<{
  info: FacultyInfo;
  departments: Department[];
  quiz: QuizTree;
}> {
  const [facultyMod, departmentsMod, quizMod] = await Promise.all([
    import(`./${slug}/faculty`),
    import(`./${slug}/departments`),
    import(`./${slug}/quiz`),
  ]);

  return {
    info: facultyMod.default as FacultyInfo,
    departments: departmentsMod.default as Department[],
    quiz: quizMod.default as QuizTree,
  };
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

export function programHref(
  facultySlug: string,
  ref: ProgramRef,
): string {
  const base = `/faculties/${facultySlug}/departments/${ref.department.id}`;
  if (ref.department.programs.length > 1) {
    return `${base}#${ref.program.anchor}`;
  }
  return base;
}

export async function getFaculty(slug: string): Promise<Faculty | null> {
  "use cache";
  cacheLife("max");
  cacheTag("faculties", `faculty:${slug}`);

  const slugs = await getFacultySlugs();
  if (!slugs.includes(slug)) return null;

  try {
    const data = await importFacultyModule(slug);
    if (data.info.slug !== slug) {
      throw new Error(
        `Slug у faculty.ts ("${data.info.slug}") не збігається з папкою ("${slug}")`,
      );
    }
    return data;
  } catch (error) {
    console.error(`Не вдалося завантажити факультет "${slug}":`, error);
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

/**
 * Довірена резолюція результату опитувальника на сервері.
 * Клієнт надсилає лише resultNodeId — програми й кафедри з конфігурації.
 */
export async function resolveQuizResult(
  facultySlug: string,
  resultNodeId: string,
): Promise<{
  faculty: Faculty;
  resultNode: QuizResultNode;
  programs: Program[];
  programRefs: ProgramRef[];
  departmentIds: string[];
} | null> {
  const faculty = await getFaculty(facultySlug);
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
