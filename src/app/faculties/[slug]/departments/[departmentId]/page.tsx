import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ClipboardList } from "lucide-react";
import { DepartmentIcon } from "@/components/DepartmentIcon";
import { PageLoading } from "@/components/PageLoading";
import { ProgramProfile } from "@/components/ProgramProfile";
import { buttonVariants } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  getDepartment,
  getFaculty,
  getFacultySlugs,
} from "@/data/faculties/loader";
import { cn } from "@/lib/utils";

export async function generateStaticParams() {
  const slugs = await getFacultySlugs();
  const params: { slug: string; departmentId: string }[] = [];

  for (const slug of slugs) {
    const faculty = await getFaculty(slug);
    if (!faculty) continue;
    for (const d of faculty.departments) {
      params.push({ slug, departmentId: d.id });
    }
  }

  return params;
}

export async function generateMetadata({
  params,
}: PageProps<"/faculties/[slug]/departments/[departmentId]">) {
  const { slug, departmentId } = await params;
  const data = await getDepartment(slug, departmentId);
  if (!data) return { title: "Кафедру не знайдено" };
  return {
    title: data.department.name,
    description: data.department.description,
  };
}

async function DepartmentContent({
  params,
}: {
  params: Promise<{ slug: string; departmentId: string }>;
}) {
  const { slug, departmentId } = await params;
  const data = await getDepartment(slug, departmentId);
  if (!data) notFound();

  const { faculty, department } = data;
  const multi = department.programs.length > 1;
  const single = department.programs[0];

  return (
    <article className="space-y-8">
      <div className="space-y-4">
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

        <div className="flex items-start gap-3 sm:gap-4">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary sm:size-14">
            <DepartmentIcon
              departmentId={department.id}
              className="size-6 sm:size-7"
            />
          </span>
          <div className="min-w-0 space-y-2">
            <p className="text-sm font-semibold tracking-wide text-primary uppercase">
              Кафедра
            </p>
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              {department.name}
            </h1>
            <p className="max-w-2xl leading-relaxed text-muted-foreground">
              {department.description}
            </p>
          </div>
        </div>

        {multi && (
          <nav className="flex flex-wrap gap-2 pt-1">
            {department.programs.map((p) => (
              <a
                key={p.id}
                href={`#${p.anchor}`}
                className={cn(
                  buttonVariants({ variant: "outline", size: "sm" }),
                  "min-h-10",
                )}
              >
                {p.code} {p.name}
              </a>
            ))}
          </nav>
        )}
      </div>

      {!multi && single ? (
        <ProgramProfile program={single} showHeader />
      ) : (
        <div className="space-y-10">
          {department.programs.map((program, index) => (
            <div key={program.id} className="space-y-6">
              {index > 0 && <Separator />}
              <ProgramProfile
                program={program}
                showHeader
                id={program.anchor}
              />
            </div>
          ))}
        </div>
      )}

      <Link
        href={`/faculties/${faculty.info.slug}/quiz`}
        className={cn(buttonVariants(), "min-h-11")}
      >
        <ClipboardList className="size-4" />
        Пройти тест факультету
      </Link>
    </article>
  );
}

export default function DepartmentPage({
  params,
}: PageProps<"/faculties/[slug]/departments/[departmentId]">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <DepartmentContent params={params} />
    </Suspense>
  );
}
