"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, RotateCcw } from "lucide-react";
import type {
  AnswerPathStep,
  Department,
  Program,
  QuizTree,
} from "@/data/types";
import { ProgramIcon } from "@/components/ProgramIcon";
import { ResultForm } from "@/components/ResultForm";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Progress,
  ProgressLabel,
  ProgressValue,
} from "@/components/ui/progress";
import { getMaxQuizDepth } from "@/lib/quiz-progress";
import { cn } from "@/lib/utils";

type QuizProps = {
  facultySlug: string;
  facultyName: string;
  quiz: QuizTree;
  departments: Department[];
};

type ProgramHit = { department: Department; program: Program };

function findProgram(
  departments: Department[],
  programId: string,
): ProgramHit | null {
  for (const department of departments) {
    const program = department.programs.find((p) => p.id === programId);
    if (program) return { department, program };
  }
  return null;
}

function programPageHref(
  facultySlug: string,
  department: Department,
  program: Program,
): string {
  const base = `/faculties/${facultySlug}/departments/${department.id}`;
  return department.programs.length > 1 ? `${base}#${program.anchor}` : base;
}

function departmentPageHref(facultySlug: string, departmentId: string): string {
  return `/faculties/${facultySlug}/departments/${departmentId}`;
}

function ProgramCard({
  facultySlug,
  hit,
  compact = false,
}: {
  facultySlug: string;
  hit: ProgramHit;
  compact?: boolean;
}) {
  const { department, program } = hit;
  return (
    <Link
      href={programPageHref(facultySlug, department, program)}
      className={cn(
        "flex items-start gap-3 rounded-xl border border-border bg-muted/40 p-4 transition hover:border-primary/40 hover:bg-accent/50",
        compact && "bg-background",
      )}
    >
      <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
        <ProgramIcon programId={program.id} className="size-5" />
      </span>
      <span className="min-w-0">
        <span className="text-xs font-medium text-muted-foreground">
          {program.code}
          {program.specialtyTitle ? ` · ${program.specialtyTitle}` : ""} ·{" "}
          {department.name}
        </span>
        <span className="mt-0.5 block font-semibold text-foreground">
          {program.name}
        </span>
        {!compact && (
          <span className="mt-1 block text-sm text-muted-foreground">
            {program.shortDescription}
          </span>
        )}
      </span>
    </Link>
  );
}

function SecondaryDepartmentLink({
  facultySlug,
  department,
  note,
}: {
  facultySlug: string;
  department: Department;
  note: string;
}) {
  return (
    <Link
      href={departmentPageHref(facultySlug, department.id)}
      className="block rounded-xl border border-dashed border-primary/30 bg-accent/30 p-4 transition hover:border-primary/50 hover:bg-accent/50"
    >
      <p className="text-xs font-semibold tracking-wide text-primary uppercase">
        Також варто розглянути
      </p>
      <p className="mt-1 font-semibold text-foreground">{department.name}</p>
      <p className="mt-1 text-sm text-muted-foreground">{note}</p>
      <p className="mt-2 text-sm font-medium text-primary">
        Перейти на сторінку кафедри →
      </p>
    </Link>
  );
}

export function Quiz({
  facultySlug,
  facultyName,
  quiz,
  departments,
}: QuizProps) {
  const [currentId, setCurrentId] = useState(quiz.startId);
  const [path, setPath] = useState<AnswerPathStep[]>([]);
  const maxDepth = useMemo(() => getMaxQuizDepth(quiz), [quiz]);

  const node = quiz.nodes[currentId];

  if (!node) {
    return (
      <Card className="border-destructive/30 bg-destructive/5">
        <CardContent>
          <p className="text-destructive">
            Помилка конфігурації опитувальника: вузол «{currentId}» не знайдено.
          </p>
        </CardContent>
      </Card>
    );
  }

  if (node.type === "result") {
    const recommended = node.programIds
      .map((id) => findProgram(departments, id))
      .filter((r): r is ProgramHit => Boolean(r));
    const primary = recommended[0];
    const sameDepartment =
      recommended.length > 1 &&
      recommended.every((r) => r.department.id === primary?.department.id);
    const crossDepartment =
      recommended.length > 1 && primary && !sameDepartment;

    return (
      <motion.div
        key="result"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28 }}
        className="space-y-6"
      >
        <div className="rounded-2xl bg-primary px-5 py-7 text-primary-foreground sm:px-8 sm:py-9">
          <p className="text-xs font-medium tracking-[0.14em] uppercase opacity-80">
            Ваш результат
          </p>
          {primary && (
            <h2 className="mt-3 text-2xl leading-tight font-semibold sm:text-4xl">
              {sameDepartment && recommended.length > 1
                ? recommended.map((r) => r.program.name).join(" · ")
                : primary.program.name}
            </h2>
          )}
          {crossDepartment && recommended.length > 1 && (
            <p className="mt-2 text-sm opacity-90 sm:text-base">
              Основна рекомендація — {primary.program.code}{" "}
              {primary.program.name}. Нижче — суміжний напрям для порівняння.
            </p>
          )}
          {sameDepartment && recommended.length > 1 && (
            <p className="mt-2 text-sm opacity-90 sm:text-base">
              Обидві програми на одній кафедрі — порівняйте секції на її
              сторінці.
            </p>
          )}
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Чому саме ця рекомендація</CardTitle>
            <CardDescription className="text-base leading-relaxed text-foreground/80">
              {node.explanation}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {sameDepartment || recommended.length === 1 ? (
              recommended.map((hit) => (
                <ProgramCard
                  key={hit.program.id}
                  facultySlug={facultySlug}
                  hit={hit}
                />
              ))
            ) : (
              <>
                {primary && (
                  <ProgramCard facultySlug={facultySlug} hit={primary} />
                )}
                {recommended.slice(1).map((hit) => {
                  const dept = hit.department;
                  const isMulti = dept.programs.length > 1;
                  if (isMulti) {
                    return (
                      <SecondaryDepartmentLink
                        key={dept.id}
                        facultySlug={facultySlug}
                        department={dept}
                        note={`Програми: ${dept.programs.map((p) => `${p.code} «${p.name}»`).join(", ")}.`}
                      />
                    );
                  }
                  return (
                    <ProgramCard
                      key={hit.program.id}
                      facultySlug={facultySlug}
                      hit={hit}
                      compact
                    />
                  );
                })}
              </>
            )}
          </CardContent>
        </Card>

        <ResultForm
          facultySlug={facultySlug}
          resultNodeId={node.id}
          answerPath={path}
        />

        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          <Button
            type="button"
            variant="outline"
            className="min-h-11"
            onClick={() => {
              setCurrentId(quiz.startId);
              setPath([]);
            }}
          >
            <RotateCcw className="size-4" />
            Пройти ще раз
          </Button>
          <Link
            href={`/faculties/${facultySlug}`}
            className={cn(buttonVariants({ variant: "ghost" }), "min-h-11")}
          >
            ← До факультету «{facultyName}»
          </Link>
        </div>
      </motion.div>
    );
  }

  const questionNumber = path.length + 1;
  const progressValue = Math.min(
    100,
    Math.round((path.length / maxDepth) * 100),
  );

  return (
    <div className="space-y-6">
      <Progress value={progressValue} className="w-full items-center">
        <ProgressLabel>
          Питання {questionNumber} з {maxDepth}
        </ProgressLabel>
        <ProgressValue />
      </Progress>

      <AnimatePresence mode="wait">
        <motion.div
          key={node.id}
          initial={{ opacity: 0, x: 16 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -12 }}
          transition={{ duration: 0.22 }}
          className="space-y-5"
        >
          <h2 className="text-2xl leading-snug font-semibold text-foreground sm:text-3xl">
            {node.text}
          </h2>

          <ul className="space-y-3">
            {node.answers.map((answer, index) => (
              <li key={`${node.id}-${index}`}>
                <button
                  type="button"
                  onClick={() => {
                    setPath((prev) => [
                      ...prev,
                      {
                        questionId: node.id,
                        answerIndex: index,
                        answerText: answer.text,
                      },
                    ]);
                    setCurrentId(answer.nextId);
                  }}
                  className="flex min-h-14 w-full items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3.5 text-left text-base leading-snug font-medium text-foreground shadow-sm transition hover:border-primary/50 hover:bg-accent active:scale-[0.99] sm:px-5"
                >
                  <span>{answer.text}</span>
                  <ArrowRight className="size-4 shrink-0 text-primary opacity-70" />
                </button>
              </li>
            ))}
          </ul>
        </motion.div>
      </AnimatePresence>

      {path.length > 0 && (
        <Button
          type="button"
          variant="ghost"
          className="min-h-11 px-0 sm:px-2"
          onClick={() => {
            const prev = path[path.length - 1];
            setPath((p) => p.slice(0, -1));
            setCurrentId(prev.questionId);
          }}
        >
          <ArrowLeft className="size-4" />
          Назад
        </Button>
      )}
    </div>
  );
}
