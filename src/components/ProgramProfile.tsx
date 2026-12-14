import {
  Briefcase,
  ClipboardList,
  GraduationCap,
  Sparkles,
} from "lucide-react";
import type { Program } from "@/data/types";
import { ProgramIcon } from "@/components/ProgramIcon";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type ProgramProfileProps = {
  program: Program;
  showHeader?: boolean;
  id?: string;
};

function MetaBlock({ program }: { program: Program }) {
  if (!program.qualification && !program.guarantor) return null;
  return (
    <Card size="sm">
      <CardContent className="space-y-2 pt-1 text-sm">
        {program.qualification && (
          <p>
            <span className="font-medium">Кваліфікація: </span>
            <span className="text-muted-foreground">{program.qualification}</span>
          </p>
        )}
        {program.guarantor && (
          <p>
            <span className="font-medium">Гарант програми: </span>
            <span className="text-muted-foreground">{program.guarantor}</span>
          </p>
        )}
      </CardContent>
    </Card>
  );
}

export function ProgramProfile({
  program,
  showHeader = true,
  id,
}: ProgramProfileProps) {
  const codeLabel = program.specialtyTitle
    ? `${program.code} · ${program.specialtyTitle}`
    : `Програма ${program.code}`;

  return (
    <div id={id} className="scroll-mt-28 space-y-4">
      {showHeader && (
        <div className="space-y-3">
          <div className="flex items-start gap-3 sm:gap-4">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <ProgramIcon programId={program.id} className="size-6" />
            </span>
            <div className="min-w-0 space-y-1">
              <p className="text-sm font-semibold tracking-wide text-primary uppercase">
                {codeLabel}
              </p>
              <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                {program.name}
              </h2>
              <p className="text-muted-foreground">{program.shortDescription}</p>
            </div>
          </div>
          <MetaBlock program={program} />
        </div>
      )}

      {!showHeader && <MetaBlock program={program} />}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <GraduationCap className="size-5 text-primary" />
            Мета та формат
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="leading-relaxed text-muted-foreground">
            {program.sections.overview}
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Sparkles className="size-5 text-primary" />
            Чим виділяється
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="leading-relaxed text-muted-foreground">
            {program.sections.advantages}
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Briefcase className="size-5 text-primary" />
            Кар&apos;єрні перспективи
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="leading-relaxed text-muted-foreground">
            {program.sections.career}
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <ClipboardList className="size-5 text-primary" />
            Ключові дисципліни
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="leading-relaxed text-muted-foreground">
            {program.sections.curriculum}
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
