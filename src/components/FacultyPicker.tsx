"use client";

import { useEffect, useId, useState } from "react";
import { useRouter } from "next/navigation";
import { Building2, ClipboardList, GraduationCap, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type FacultyPickerItem = {
  slug: string;
  name: string;
  shortName: string;
  description: string;
};

type FacultyPickerMode = "browse" | "quiz";

type FacultyPickerProps = {
  faculties: FacultyPickerItem[];
  /** Controlled open (optional — for header with external trigger) */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Default mode when opening via built-in trigger */
  defaultMode?: FacultyPickerMode;
  /** Render built-in trigger button */
  trigger?: "faculties" | "quiz" | "none";
  triggerClassName?: string;
};

export function FacultyPicker({
  faculties,
  open: controlledOpen,
  onOpenChange,
  defaultMode = "browse",
  trigger = "faculties",
  triggerClassName,
}: FacultyPickerProps) {
  const router = useRouter();
  const titleId = useId();
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const [mode, setMode] = useState<FacultyPickerMode>(defaultMode);

  const isControlled = controlledOpen !== undefined;
  const open = isControlled ? controlledOpen : uncontrolledOpen;

  function setOpen(next: boolean) {
    if (!isControlled) setUncontrolledOpen(next);
    onOpenChange?.(next);
  }

  function openWithMode(nextMode: FacultyPickerMode) {
    setMode(nextMode);
    setOpen(true);
  }

  useEffect(() => {
    if (!open) return;

    function close() {
      if (!isControlled) setUncontrolledOpen(false);
      onOpenChange?.(false);
    }

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, isControlled, onOpenChange]);

  function selectFaculty(slug: string) {
    setOpen(false);
    if (mode === "quiz") {
      router.push(`/faculties/${slug}/quiz`);
    } else {
      router.push(`/faculties/${slug}`);
    }
  }

  return (
    <>
      {trigger === "faculties" && (
        <Button
          type="button"
          variant="ghost"
          className={cn("min-h-11 gap-1.5 px-3", triggerClassName)}
          onClick={() => openWithMode("browse")}
          aria-expanded={open}
          aria-haspopup="dialog"
        >
          <GraduationCap className="size-4" />
          Факультети
        </Button>
      )}
      {trigger === "quiz" && (
        <Button
          type="button"
          className={cn("min-h-11", triggerClassName)}
          onClick={() => openWithMode("quiz")}
          aria-expanded={open}
          aria-haspopup="dialog"
        >
          <ClipboardList className="size-4" />
          Пройти тест
        </Button>
      )}

      {open && (
        <div className="fixed inset-0 z-50" role="presentation">
          <button
            type="button"
            className="absolute inset-0 bg-foreground/40"
            aria-label="Закрити"
            onClick={() => setOpen(false)}
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            className="absolute inset-x-0 top-0 max-h-[min(100dvh,720px)] overflow-y-auto border-b border-border bg-background shadow-lg"
          >
            <div className="mx-auto max-w-5xl px-4 py-5 sm:px-6 sm:py-6">
              <div className="mb-5 flex items-start justify-between gap-3">
                <div>
                  <h2
                    id={titleId}
                    className="text-xl font-semibold tracking-tight sm:text-2xl"
                  >
                    {mode === "quiz"
                      ? "Оберіть факультет для тесту"
                      : "Факультети"}
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {mode === "quiz"
                      ? "Спочатку оберіть факультет — далі відкриється його опитувальник."
                      : "Оберіть факультет, щоб переглянути кафедри та програми."}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="min-h-11 min-w-11 shrink-0"
                  onClick={() => setOpen(false)}
                  aria-label="Закрити"
                >
                  <X className="size-5" />
                </Button>
              </div>

              {faculties.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Поки немає жодного факультету в даних.
                </p>
              ) : (
                <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {faculties.map((f) => (
                    <li key={f.slug}>
                      <button
                        type="button"
                        onClick={() => selectFaculty(f.slug)}
                        className="flex h-full min-h-28 w-full flex-col rounded-xl border border-border bg-card p-4 text-left transition hover:border-primary/40 hover:bg-accent/40 active:scale-[0.99]"
                      >
                        <span className="mb-2 flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                          <Building2 className="size-4" />
                        </span>
                        <span className="text-xs font-semibold tracking-wide text-primary uppercase">
                          {f.shortName}
                        </span>
                        <span className="mt-1 font-semibold text-foreground">
                          {f.name}
                        </span>
                        <span className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                          {f.description}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
