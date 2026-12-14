"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { adminFetch } from "@/lib/admin-fetch";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";

type FacultyOpt = { slug: string; short_name: string; name: string };

/**
 * Основний шлях для нефахівця: скопіювати структуру опитувальника
 * (напр. ФІТ) у чернетку поточного факультету.
 */
export function CloneQuizButton({ facultySlug }: { facultySlug: string }) {
  const router = useRouter();
  const [faculties, setFaculties] = useState<FacultyOpt[]>([]);
  const [source, setSource] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      const res = await adminFetch("/api/admin/content/faculties");
      const data = await res.json();
      if (!res.ok) return;
      const list = (data.faculties ?? []) as FacultyOpt[];
      setFaculties(list.filter((f) => f.slug !== facultySlug));
      const fit = list.find((f) => f.slug === "it" && f.slug !== facultySlug);
      setSource(fit?.slug ?? list.find((f) => f.slug !== facultySlug)?.slug ?? "");
    })();
  }, [facultySlug]);

  async function onClone() {
    if (!source) return;
    if (
      !window.confirm(
        "Замінити чернетку опитувальника цього факультету копією структури з обраного джерела? Тексти можна буде відредагувати; прив'язки програм потрібно перевірити.",
      )
    ) {
      return;
    }
    setBusy(true);
    setError(null);
    setOk(null);
    try {
      const res = await adminFetch(
        `/api/admin/content/faculties/${facultySlug}/quiz/clone`,
        {
          method: "POST",
          body: JSON.stringify({
            sourceFacultySlug: source,
            preferPublished: true,
          }),
        },
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Не вдалося скопіювати");
        return;
      }
      setOk(data.note ?? "Скопійовано");
      router.push(`/admin/content/${facultySlug}/quiz`);
      router.refresh();
    } catch {
      setError("Мережева помилка");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="border-primary/25">
      <CardHeader>
        <CardTitle className="text-lg">
          Створити опитувальник на основі наявного
        </CardTitle>
        <CardDescription>
          Рекомендований шлях: копіює розгалуження (наприклад з ФІТ) у чернетку
          цього факультету. Створення з нуля — через порожнє дерево в редакторі.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="space-y-1.5">
          <Label htmlFor="clone-source">Джерело</Label>
          <select
            id="clone-source"
            value={source}
            onChange={(e) => setSource(e.target.value)}
            className="flex h-11 w-full max-w-md rounded-lg border border-input bg-transparent px-2.5 text-sm"
          >
            {faculties.length === 0 && (
              <option value="">Немає інших факультетів</option>
            )}
            {faculties.map((f) => (
              <option key={f.slug} value={f.slug}>
                {f.short_name} — {f.name}
              </option>
            ))}
          </select>
        </div>
        {error && (
          <p className="text-sm text-destructive">{error}</p>
        )}
        {ok && <p className="text-sm text-primary">{ok}</p>}
        <Button
          type="button"
          disabled={busy || !source}
          onClick={() => void onClone()}
          className="min-h-11"
        >
          {busy ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              Копіювання…
            </>
          ) : (
            "Скопіювати структуру в цей факультет"
          )}
        </Button>
      </CardContent>
    </Card>
  );
}
