import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase";

/**
 * Проста аналітика: GET /api/stats?token=STATS_SECRET_TOKEN
 * Підрахунки загалом і по факультетах / кафедрах / програмах.
 */
export async function GET(request: Request) {
  const secret = process.env.STATS_SECRET_TOKEN;
  if (!secret) {
    return NextResponse.json(
      { error: "STATS_SECRET_TOKEN не налаштовано" },
      { status: 500 },
    );
  }

  const token = new URL(request.url).searchParams.get("token");
  if (!token || token !== secret) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("quiz_submissions")
      .select("faculty_slug, department_ids, program_ids");

    if (error) {
      console.error("Stats query error:", error);
      return NextResponse.json(
        { error: "Не вдалося отримати статистику" },
        { status: 500 },
      );
    }

    const rows = data ?? [];
    const byFaculty: Record<string, number> = {};
    const byDepartment: Record<string, number> = {};
    const byProgram: Record<string, number> = {};

    for (const row of rows) {
      const slug = row.faculty_slug as string;
      byFaculty[slug] = (byFaculty[slug] ?? 0) + 1;

      for (const deptId of (row.department_ids as string[] | null) ?? []) {
        byDepartment[deptId] = (byDepartment[deptId] ?? 0) + 1;
      }
      for (const programId of (row.program_ids as string[] | null) ?? []) {
        byProgram[programId] = (byProgram[programId] ?? 0) + 1;
      }
    }

    return NextResponse.json({
      total: rows.length,
      byFaculty,
      byDepartment,
      byProgram,
    });
  } catch (error) {
    console.error("Stats error:", error);
    return NextResponse.json(
      { error: "Помилка сервера" },
      { status: 500 },
    );
  }
}
