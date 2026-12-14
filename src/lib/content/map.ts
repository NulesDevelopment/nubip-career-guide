import type {
  Department,
  Faculty,
  FacultyContacts,
  FacultyInfo,
  Program,
  ProgramSections,
  QuizNode,
  QuizTree,
} from "@/data/types";

export type FacultyRow = {
  slug: string;
  name: string;
  short_name: string;
  description: string;
  dean: string;
  founded_note: string;
  scale: string;
  alumni: string;
  research_areas: string;
  facilities: string;
  mobility: string;
  contacts: FacultyContacts;
  applicant_links: { label: string; href: string }[];
  sort_order: number;
};

export type DepartmentRow = {
  id: string;
  faculty_slug: string;
  name: string;
  description: string;
  sort_order: number;
};

export type ProgramRow = {
  id: string;
  department_id: string;
  code: string;
  name: string;
  anchor: string;
  specialty_title: string | null;
  qualification: string | null;
  guarantor: string | null;
  short_description: string;
  sections: ProgramSections;
  sort_order: number;
};

export type QuizNodeRow = {
  revision_id: string;
  id: string;
  type: "question" | "result";
  question_text: string | null;
  options: { text: string; nextId: string }[];
  result_program_ids: string[] | null;
  explanation: string | null;
};

export type QuizRevisionRow = {
  id: string;
  faculty_slug: string;
  status: "draft" | "published" | "archived";
  start_node_id: string;
  label: string | null;
  created_at: string;
  published_at: string | null;
};

export function facultyRowToInfo(row: FacultyRow): FacultyInfo {
  return {
    slug: row.slug,
    name: row.name,
    shortName: row.short_name,
    description: row.description,
    dean: row.dean,
    foundedNote: row.founded_note,
    scale: row.scale,
    alumni: row.alumni,
    researchAreas: row.research_areas,
    facilities: row.facilities,
    mobility: row.mobility,
    contacts: row.contacts,
    applicantLinks: row.applicant_links ?? [],
  };
}

export function programRowToProgram(row: ProgramRow): Program {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    anchor: row.anchor,
    specialtyTitle: row.specialty_title ?? undefined,
    qualification: row.qualification ?? undefined,
    guarantor: row.guarantor ?? undefined,
    shortDescription: row.short_description,
    sections: row.sections,
  };
}

export function assembleFaculty(
  info: FacultyInfo,
  departmentRows: DepartmentRow[],
  programRows: ProgramRow[],
  quiz: QuizTree,
): Faculty {
  const programsByDept = new Map<string, Program[]>();
  for (const p of programRows) {
    const list = programsByDept.get(p.department_id) ?? [];
    list.push(programRowToProgram(p));
    programsByDept.set(p.department_id, list);
  }

  const departments: Department[] = departmentRows
    .slice()
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((d) => ({
      id: d.id,
      name: d.name,
      description: d.description,
      programs: (programsByDept.get(d.id) ?? []).sort((a, b) => {
        const ao =
          programRows.find((r) => r.id === a.id)?.sort_order ?? 0;
        const bo =
          programRows.find((r) => r.id === b.id)?.sort_order ?? 0;
        return ao - bo;
      }),
    }));

  return { info, departments, quiz };
}

export function quizNodesToTree(
  startNodeId: string,
  rows: QuizNodeRow[],
): QuizTree {
  const nodes: Record<string, QuizNode> = {};
  for (const row of rows) {
    if (row.type === "question") {
      nodes[row.id] = {
        type: "question",
        id: row.id,
        text: row.question_text ?? "",
        answers: (row.options ?? []).map((o) => ({
          text: o.text,
          nextId: o.nextId,
          ...((o as { branchLabel?: string }).branchLabel
            ? { branchLabel: (o as { branchLabel?: string }).branchLabel }
            : {}),
        })),
      };
    } else {
      const ids = (row.result_program_ids ?? []) as string[];
      const programIds =
        ids.length >= 2
          ? ([ids[0], ids[1]] as [string, string])
          : ([ids[0] ?? ""] as [string]);
      nodes[row.id] = {
        type: "result",
        id: row.id,
        programIds,
        explanation: row.explanation ?? "",
      };
    }
  }
  return { startId: startNodeId, nodes };
}

export function treeToQuizNodeRows(
  revisionId: string,
  tree: QuizTree,
): QuizNodeRow[] {
  return Object.values(tree.nodes).map((node) => {
    if (node.type === "question") {
      return {
        revision_id: revisionId,
        id: node.id,
        type: "question" as const,
        question_text: node.text,
        options: node.answers.map((a) => ({
          text: a.text,
          nextId: a.nextId,
          ...(a.branchLabel ? { branchLabel: a.branchLabel } : {}),
        })),
        result_program_ids: null,
        explanation: null,
      };
    }
    return {
      revision_id: revisionId,
      id: node.id,
      type: "result" as const,
      question_text: null,
      options: [],
      result_program_ids: [...node.programIds],
      explanation: node.explanation,
    };
  });
}

export function infoToFacultyRow(
  info: FacultyInfo,
  sortOrder = 0,
): FacultyRow {
  return {
    slug: info.slug,
    name: info.name,
    short_name: info.shortName,
    description: info.description,
    dean: info.dean,
    founded_note: info.foundedNote,
    scale: info.scale,
    alumni: info.alumni,
    research_areas: info.researchAreas,
    facilities: info.facilities,
    mobility: info.mobility,
    contacts: info.contacts,
    applicant_links: info.applicantLinks,
    sort_order: sortOrder,
  };
}
