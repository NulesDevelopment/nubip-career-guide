import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { PageLoading } from "@/components/PageLoading";
import { Quiz } from "@/components/Quiz";
import { buttonVariants } from "@/components/ui/button";
import { getFaculty, getFacultySlugs } from "@/data/faculties/loader";
import { cn } from "@/lib/utils";

export async function generateStaticParams() {
  const slugs = await getFacultySlugs();
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/faculties/[slug]/quiz">) {
  const { slug } = await params;
  const faculty = await getFaculty(slug);
  if (!faculty) return { title: "Опитувальник" };
  return {
    title: `Тест · ${faculty.info.shortName}`,
    description: `Профорієнтаційний тест факультету «${faculty.info.name}»`,
  };
}

async function QuizContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const faculty = await getFaculty(slug);
  if (!faculty) notFound();

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <div className="space-y-3">
        <Link
          href={`/faculties/${faculty.info.slug}`}
          className={cn(
            buttonVariants({ variant: "ghost" }),
            "min-h-11 -ml-2 w-fit px-2",
          )}
        >
          <ArrowLeft className="size-4" />
          {faculty.info.shortName}
        </Link>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Профорієнтаційний тест
        </h1>
        <p className="text-muted-foreground">
          Кілька коротких питань — і ви отримаєте 1–2 рекомендовані програми
          факультету «{faculty.info.name}».
        </p>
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

export default function QuizPage({
  params,
}: PageProps<"/faculties/[slug]/quiz">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <QuizContent params={params} />
    </Suspense>
  );
}
