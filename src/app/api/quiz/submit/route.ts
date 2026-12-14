import { NextResponse } from "next/server";
import { z } from "zod";
import { programHref, resolveQuizResult } from "@/data/faculties/loader";
import { getSiteOrigin, sendQuizResultEmail } from "@/lib/email";
import { getSupabaseAdmin } from "@/lib/supabase";

const answerPathStepSchema = z.object({
  questionId: z.string().min(1),
  answerIndex: z.number().int().nonnegative(),
  answerText: z.string().min(1),
});

const bodySchema = z.object({
  facultySlug: z.string().min(1),
  /** Лише ID фінального вузла — текст результату з клієнта не приймаємо */
  resultNodeId: z.string().min(1),
  email: z.string().email("Некоректна email-адреса"),
  firstName: z
    .string()
    .trim()
    .min(1, "Вкажіть ім'я")
    .max(80, "Занадто довге ім'я"),
  lastName: z
    .string()
    .trim()
    .min(1, "Вкажіть прізвище")
    .max(80, "Занадто довге прізвище"),
  answerPath: z.array(answerPathStepSchema).max(50),
});

export async function POST(request: Request) {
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

  const { facultySlug, resultNodeId, email, firstName, lastName, answerPath } =
    parsed.data;
  const fullName = `${firstName} ${lastName}`;

  const resolved = await resolveQuizResult(facultySlug, resultNodeId);
  if (!resolved) {
    return NextResponse.json(
      { error: "Невідомий факультет або результат опитувальника" },
      { status: 400 },
    );
  }

  const { faculty, resultNode, programs, programRefs, departmentIds } =
    resolved;
  const programIds = programs.map((p) => p.id);
  const siteOrigin = getSiteOrigin(new URL(request.url).origin);

  const missingEnv = [
    "SUPABASE_URL",
    "SUPABASE_SERVICE_ROLE_KEY",
    "RESEND_API_KEY",
    "RESEND_FROM_EMAIL",
  ].filter((key) => !process.env[key]);

  if (missingEnv.length > 0) {
    console.error("Quiz submit: missing env", missingEnv);
    return NextResponse.json(
      {
        error:
          "Сервер не налаштовано: відсутні змінні середовища. Скопіюйте .env.example у .env.local і заповніть ключі.",
        missing: missingEnv,
      },
      { status: 503 },
    );
  }

  try {
    const supabase = getSupabaseAdmin();
    const { error: dbError } = await supabase.from("quiz_submissions").insert({
      faculty_slug: faculty.info.slug,
      program_ids: programIds,
      department_ids: departmentIds,
      email,
      first_name: firstName,
      last_name: lastName,
      result_node_id: resultNode.id,
      answer_path: answerPath,
    });

    if (dbError) {
      console.error("Supabase insert error:", dbError);
      const tableMissing =
        dbError.code === "PGRST205" ||
        /Could not find the table/i.test(dbError.message ?? "");
      return NextResponse.json(
        {
          error: tableMissing
            ? "У Supabase немає таблиці quiz_submissions. Відкрийте SQL Editor проєкту й виконайте файл supabase/schema.sql."
            : "Не вдалося зберегти результат у базі. Перевірте схему (program_ids, department_ids) і ключі Supabase.",
          code: dbError.code,
          detail: dbError.message,
        },
        { status: 500 },
      );
    }

    await sendQuizResultEmail({
      to: email,
      name: fullName,
      facultyName: faculty.info.name,
      explanation: resultNode.explanation,
      programs: programRefs.map((ref) => ({
        code: ref.program.code,
        name: ref.program.name,
        shortDescription: ref.program.shortDescription,
        departmentName: ref.department.name,
        href: `${siteOrigin}${programHref(faculty.info.slug, ref)}`,
      })),
    });
  } catch (error) {
    console.error("Quiz submit error:", error);
    return NextResponse.json(
      { error: "Помилка збереження або надсилання листа" },
      { status: 500 },
    );
  }

  return NextResponse.json({ ok: true });
}
