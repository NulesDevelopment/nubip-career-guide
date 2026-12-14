export type QuizSubmissionInsert = {
  faculty_slug: string;
  program_ids: string[];
  department_ids: string[];
  email: string;
  first_name: string;
  last_name: string;
  result_node_id: string;
  answer_path: unknown;
};

export type AdminRole = "super_admin" | "faculty_admin";

export type AdminProfile = {
  id: string;
  role: AdminRole;
  faculty_slug: string | null;
  created_at: string;
};

export type AdminUserRow = AdminProfile & {
  email: string;
};
