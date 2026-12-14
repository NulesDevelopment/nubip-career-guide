import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ClipboardList,
  Mail,
  MapPin,
  Phone,
} from "lucide-react";
import { DepartmentIcon } from "@/components/DepartmentIcon";
import { PageLoading } from "@/components/PageLoading";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { getFaculty, getFacultySlugs } from "@/data/faculties/loader";
import { cn } from "@/lib/utils";

export async function generateStaticParams() {
  const slugs = await getFacultySlugs();
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/faculties/[slug]">) {
  const { slug } = await params;
  const faculty = await getFaculty(slug);
  if (!faculty) return { title: "Факультет не знайдено" };
  return {
    title: faculty.info.name,
    description: faculty.info.description,
  };
}

async function FacultyContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const faculty = await getFaculty(slug);
  if (!faculty) notFound();

  const { info, departments } = faculty;
  const { contacts } = info;

  return (
    <div className="space-y-10">
      <div className="space-y-4">
        <Link
          href="/"
          className={cn(
            buttonVariants({ variant: "ghost" }),
            "min-h-11 -ml-2 w-fit px-2",
          )}
        >
          <ArrowLeft className="size-4" />
          На головну
        </Link>
        <p className="text-sm font-semibold tracking-wide text-primary uppercase">
          {info.shortName}
        </p>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          {info.name}
        </h1>
        <p className="max-w-2xl leading-relaxed text-muted-foreground">
          {info.description}
        </p>
        <Link
          href={`/faculties/${info.slug}/quiz`}
          className={cn(buttonVariants(), "min-h-11")}
        >
          <ClipboardList className="size-4" />
          Пройти тест
        </Link>
      </div>

      <section className="space-y-4">
        <h2 className="text-2xl font-semibold tracking-tight">Про факультет</h2>
        <Card>
          <CardContent className="space-y-4 pt-1 text-sm leading-relaxed">
            <div>
              <p className="font-medium">Декан</p>
              <p className="mt-1 text-muted-foreground">{info.dean}</p>
            </div>
            <Separator />
            <div>
              <p className="font-medium">Історія</p>
              <p className="mt-1 text-muted-foreground">{info.foundedNote}</p>
            </div>
            <div>
              <p className="font-medium">Масштаб</p>
              <p className="mt-1 text-muted-foreground">{info.scale}</p>
            </div>
            <div>
              <p className="font-medium">Випускники</p>
              <p className="mt-1 text-muted-foreground">{info.alumni}</p>
            </div>
            <div>
              <p className="font-medium">Наукові напрями</p>
              <p className="mt-1 text-muted-foreground">{info.researchAreas}</p>
            </div>
            <div>
              <p className="font-medium">Матеріальна база</p>
              <p className="mt-1 text-muted-foreground">{info.facilities}</p>
            </div>
            <div>
              <p className="font-medium">Міжнародна мобільність</p>
              <p className="mt-1 text-muted-foreground">{info.mobility}</p>
            </div>
          </CardContent>
        </Card>
      </section>

      <section className="space-y-4">
        <div className="space-y-1">
          <h2 className="text-2xl font-semibold tracking-tight">Кафедри</h2>
          <p className="max-w-2xl text-sm text-muted-foreground">
            Оберіть кафедру, щоб переглянути освітні програми, дисципліни та
            кар&apos;єрні перспективи.
          </p>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {departments.map((d) => (
            <Card key={d.id} className="h-full transition hover:ring-primary/25">
              <CardHeader>
                <div className="flex items-start gap-3">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <DepartmentIcon departmentId={d.id} className="size-5" />
                  </span>
                  <div className="min-w-0 space-y-1">
                    <CardTitle className="text-lg leading-snug">
                      {d.name}
                    </CardTitle>
                    <CardDescription className="line-clamp-3 leading-relaxed">
                      {d.description}
                    </CardDescription>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground">
                  {d.programs.length === 1
                    ? `Програма: ${d.programs[0].code} ${d.programs[0].name}`
                    : `Програми: ${d.programs.map((p) => p.code).join(", ")}`}
                </p>
              </CardHeader>
              <CardFooter>
                <Link
                  href={`/faculties/${info.slug}/departments/${d.id}`}
                  className={cn(
                    buttonVariants({ variant: "outline" }),
                    "min-h-11 w-full",
                  )}
                >
                  Детальніше
                </Link>
              </CardFooter>
            </Card>
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-2xl font-semibold tracking-tight">Контакти</h2>
        <Card>
          <CardContent className="space-y-3 pt-1 text-sm">
            <p className="flex items-start gap-2 text-muted-foreground">
              <MapPin className="mt-0.5 size-4 shrink-0 text-primary" />
              {contacts.address}
            </p>
            <p className="flex items-center gap-2 text-muted-foreground">
              <Phone className="size-4 shrink-0 text-primary" />
              {contacts.phones.join(", ")}
            </p>
            <p className="flex items-center gap-2">
              <Mail className="size-4 shrink-0 text-primary" />
              <a
                href={`mailto:${contacts.email}`}
                className="text-primary underline-offset-2 hover:underline"
              >
                {contacts.email}
              </a>
            </p>
            <div className="flex flex-wrap gap-x-4 gap-y-1 pt-1">
              {contacts.social.map((s) => (
                <a
                  key={s.href}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary underline-offset-2 hover:underline"
                >
                  {s.label}
                </a>
              ))}
            </div>
            {info.applicantLinks.length > 0 && (
              <ul className="space-y-1 border-t border-border pt-3">
                {info.applicantLinks.map((link) => (
                  <li key={link.href}>
                    <a
                      href={link.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary underline-offset-2 hover:underline"
                    >
                      {link.label} ↗
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}

export default function FacultyPage({
  params,
}: PageProps<"/faculties/[slug]">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <FacultyContent params={params} />
    </Suspense>
  );
}
