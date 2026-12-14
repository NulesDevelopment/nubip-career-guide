import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { GraduationCap } from "lucide-react";
import { FacultyPicker } from "@/components/FacultyPicker";
import { Button } from "@/components/ui/button";
import { getAllFaculties } from "@/data/faculties/loader";

async function FacultyNav() {
  const faculties = await getAllFaculties();
  const items = faculties.map(({ info }) => ({
    slug: info.slug,
    name: info.name,
    shortName: info.shortName,
    description: info.description,
  }));

  return <FacultyPicker faculties={items} trigger="faculties" />;
}

function FacultyNavFallback() {
  return (
    <Button type="button" variant="ghost" className="min-h-11 gap-1.5 px-3" disabled>
      <GraduationCap className="size-4" />
      Факультети
    </Button>
  );
}

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border/80 bg-background/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-6 sm:py-4">
        <Link href="/" className="group flex min-w-0 items-center gap-2.5 sm:gap-3">
          <Image
            src="/brand/nubip-logo.png"
            alt="Логотип НУБіП України"
            width={40}
            height={53}
            className="h-10 w-auto shrink-0 sm:h-12"
            priority
          />
          <span className="flex min-w-0 flex-col">
            <span className="truncate text-base font-semibold tracking-tight text-foreground transition group-hover:text-primary sm:text-lg">
              НУБіП Career Guide
            </span>
            <span className="hidden text-xs text-muted-foreground sm:inline">
              Профорієнтація для абітурієнтів
            </span>
          </span>
        </Link>
        <nav>
          <Suspense fallback={<FacultyNavFallback />}>
            <FacultyNav />
          </Suspense>
        </nav>
      </div>
    </header>
  );
}
