import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { PageLoading } from "@/components/PageLoading";
import { Quiz } from "@/components/Quiz";
import { getCurrentAdminProfile } from "@/lib/auth/admin";
import { getFacultyDraft } from "@/data/faculties/loader";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const metadata = { title: "Preview опитувальника" };
export const instant = false;

async function Preview({ slug }: { slug: string }) {
  const ctx = await getCurrentAdminProfile();
  if (!ctx) redirect("/admin/login");
  if (
    ctx.profile.role === "faculty_admin" &&
    ctx.profile.faculty_slug !== slug
  ) {
    redirect("/admin/content");
  }

  const faculty = await getFacultyDraft(slug);
  if (!faculty) {
    return (
      <p className="text-sm text-destructive">
        Немає draft. Збережіть дерево або запустіть seed:content.
      </p>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <Link
          href={`/admin/content/${slug}/quiz`}
          className={cn(buttonVariants({ variant: "ghost" }), "mb-2 min-h-9 px-0")}
        >
          ← До редактора
        </Link>
        <p className="rounded-lg bg-amber-500/15 px-3 py-2 text-sm text-amber-900 dark:text-amber-100">
          Preview-режим: чернетка, не опубліковане дерево. Результат на пошту
          краще не надсилати звідси в проді.
        </p>
        <h1 className="mt-4 text-2xl font-semibold tracking-tight">
          Пройти тест (draft)
        </h1>
      </div>
      <Quiz
        facultySlug={faculty.info.slug}
        facultyName={faculty.info.name}
        quiz={faculty.quiz}
        departments={faculty.departments}
      />
    </div>
  );
}

export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return (
    <Suspense fallback={<PageLoading />}>
      <Preview slug={slug} />
    </Suspense>
  );
}
