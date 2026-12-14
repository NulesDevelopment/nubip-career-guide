import { Suspense } from "react";
import { ChevronDown, MapPin } from "lucide-react";
import { FacultyPicker } from "@/components/FacultyPicker";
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
          НУБіП Career Guide
        </p>
        <h1 className="text-3xl leading-tight font-semibold tracking-tight text-foreground sm:text-5xl">
          Знайди спеціальність, яка тобі підходить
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

      <section className="relative left-1/2 w-screen -translate-x-1/2 bg-primary/[0.07]">
        <div className="mx-auto max-w-5xl space-y-8 px-4 py-10 sm:px-6 sm:py-14">
          <div className="max-w-2xl space-y-3">
            <h2 className="text-2xl font-semibold tracking-tight">
              Про університет
            </h2>
            <p className="leading-relaxed text-muted-foreground">
              {university.intro}
            </p>
          </div>

          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
            {university.stats.map((stat) => (
              <li
                key={stat.label}
                className="rounded-xl bg-background/70 px-4 py-4 text-center shadow-sm ring-1 ring-primary/10 backdrop-blur-sm sm:py-5"
              >
                <p className="text-2xl font-semibold tracking-tight text-primary sm:text-3xl">
                  {stat.value}
                </p>
                <p className="mt-1 text-xs leading-snug text-muted-foreground sm:text-sm">
                  {stat.label}
                </p>
              </li>
            ))}
          </ul>

          <div className="flex items-start gap-3 rounded-xl bg-background/80 px-4 py-3.5 ring-1 ring-primary/10 sm:max-w-md">
            <MapPin
              className="mt-0.5 size-4 shrink-0 text-primary"
              aria-hidden
            />
            <div className="min-w-0 space-y-0.5">
              <p className="text-sm font-medium text-foreground">Розташування</p>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {university.location}
              </p>
            </div>
          </div>

          <details className="group rounded-xl bg-background/60 ring-1 ring-primary/10 open:bg-background/80">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3.5 text-sm font-medium text-foreground marker:content-none [&::-webkit-details-marker]:hidden">
              Детальніше про університет
              <ChevronDown
                className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180"
                aria-hidden
              />
            </summary>
            <div className="space-y-5 border-t border-primary/10 px-4 py-5 text-sm leading-relaxed">
              <p>
                <span className="font-semibold text-foreground">
                  {university.fullName}
                </span>{" "}
                <span className="text-muted-foreground">
                  ({university.englishName}). {university.status}
                </span>
              </p>
              <div className="space-y-1.5">
                <p className="font-medium text-foreground">Історія назви</p>
                <p className="text-muted-foreground">{university.history}</p>
              </div>
              <div className="space-y-1.5">
                <p className="font-medium text-foreground">Керівництво</p>
                <p className="text-muted-foreground">{university.leadership}</p>
              </div>
              <div className="space-y-1.5">
                <p className="font-medium text-foreground">Досягнення</p>
                <p className="text-muted-foreground">
                  {university.achievements}
                </p>
              </div>
              <div className="space-y-1.5">
                <p className="font-medium text-foreground">Стратегія</p>
                <p className="text-muted-foreground">{university.strategy}</p>
              </div>
              <div className="space-y-1.5">
                <p className="font-medium text-foreground">
                  Міжнародна співпраця
                </p>
                <p className="text-muted-foreground">
                  {university.international}
                </p>
              </div>
            </div>
          </details>
        </div>
      </section>
    </div>
  );
}
