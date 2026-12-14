import { Suspense } from "react";
import { MapPin } from "lucide-react";
import { FacultyPicker } from "@/components/FacultyPicker";
import {
  Card,
  CardContent,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { getAllFaculties } from "@/data/faculties/loader";
import university from "@/data/university";

async function HomeActions() {
  const faculties = await getAllFaculties();
  const items = faculties.map(({ info }) => ({
    slug: info.slug,
    name: info.name,
    shortName: info.shortName,
    description: info.description,
  }));

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
      <FacultyPicker faculties={items} trigger="quiz" />
      <FacultyPicker faculties={items} trigger="faculties" />
    </div>
  );
}

export default function HomePage() {
  return (
    <div className="space-y-12">
      <section className="max-w-2xl space-y-4">
        <p className="text-xs font-semibold tracking-[0.16em] text-primary uppercase">
          {university.shortName}
        </p>
        <h1 className="text-3xl leading-tight font-semibold tracking-tight text-foreground sm:text-5xl">
          НУБіП Career Guide
        </h1>
        <p className="text-base leading-relaxed text-muted-foreground sm:text-lg">
          Оберіть факультет, ознайомтеся з кафедрами та програмами, пройдіть
          короткий тест — отримаєте 1–2 рекомендації з поясненням на пошту.
        </p>
        <Suspense
          fallback={
            <div className="h-11 w-56 animate-pulse rounded-lg bg-muted" />
          }
        >
          <HomeActions />
        </Suspense>
      </section>

      <section className="space-y-5">
        <h2 className="text-2xl font-semibold tracking-tight">
          Про університет
        </h2>
        <Card>
          <CardContent className="space-y-4 pt-1">
            <p className="leading-relaxed">
              <span className="font-semibold text-foreground">
                {university.fullName}
              </span>{" "}
              <span className="text-muted-foreground">
                ({university.englishName}). {university.status}
              </span>
            </p>
            <p className="leading-relaxed text-muted-foreground">
              {university.history}
            </p>
            <Separator />
            <dl className="grid gap-4 text-sm sm:grid-cols-2">
              <div className="space-y-1">
                <dt className="flex items-center gap-1.5 font-medium text-foreground">
                  <MapPin className="size-3.5 text-primary" />
                  Розташування
                </dt>
                <dd className="text-muted-foreground">{university.location}</dd>
              </div>
              <div className="space-y-1">
                <dt className="font-medium text-foreground">Керівництво</dt>
                <dd className="text-muted-foreground">{university.leadership}</dd>
              </div>
              <div className="space-y-1 sm:col-span-2">
                <dt className="font-medium text-foreground">Досягнення</dt>
                <dd className="text-muted-foreground">
                  {university.achievements}
                </dd>
              </div>
              <div className="space-y-1 sm:col-span-2">
                <dt className="font-medium text-foreground">Стратегія</dt>
                <dd className="text-muted-foreground">{university.strategy}</dd>
              </div>
              <div className="space-y-1 sm:col-span-2">
                <dt className="font-medium text-foreground">
                  Міжнародна співпраця
                </dt>
                <dd className="text-muted-foreground">
                  {university.international}
                </dd>
              </div>
            </dl>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
