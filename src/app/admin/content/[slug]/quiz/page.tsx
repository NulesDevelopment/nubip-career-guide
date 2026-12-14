import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { QuizTreeEditor } from "@/components/admin/QuizTreeEditor";
import { PageLoading } from "@/components/PageLoading";
import { getCurrentAdminProfile } from "@/lib/auth/admin";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const metadata = { title: "Опитувальник" };
export const instant = false;

async function QuizEditorPage({ slug }: { slug: string }) {
  const ctx = await getCurrentAdminProfile();
  if (!ctx) redirect("/admin/login");
  if (
    ctx.profile.role === "faculty_admin" &&
    ctx.profile.faculty_slug !== slug
  ) {
    redirect("/admin/content");
  }

  return (
    <div className="space-y-6">
      <div>
        <Link
          href={`/admin/content/${slug}`}
          className={cn(buttonVariants({ variant: "ghost" }), "mb-2 min-h-9 px-0")}
        >
          ← До факультету
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          Опитувальник · {slug}
        </h1>
        <p className="mt-1 text-muted-foreground">
          Структурований редактор: картки питань і результатів, draft / publish /
          preview / rollback.
        </p>
      </div>
      <QuizTreeEditor facultySlug={slug} />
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
      <QuizEditorPage slug={slug} />
    </Suspense>
  );
}
