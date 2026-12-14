"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { adminFetch } from "@/lib/admin-fetch";
import { CloneQuizButton } from "@/components/admin/CloneQuizButton";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

type Dept = { id: string; name: string; description: string };

export function FacultyContentForm({
  slug,
  initial,
  departments,
}: {
  slug: string;
  initial: {
    name: string;
    short_name: string;
    description: string;
    dean: string;
    founded_note: string;
    scale: string;
    alumni: string;
    research_areas: string;
    facilities: string;
    mobility: string;
  };
  departments: Dept[];
}) {
  const [form, setForm] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function setField(key: keyof typeof form, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      const res = await adminFetch(`/api/admin/content/faculties/${slug}`, {
        method: "PATCH",
        body: JSON.stringify({
          name: form.name,
          shortName: form.short_name,
          description: form.description,
          dean: form.dean,
          foundedNote: form.founded_note,
          scale: form.scale,
          alumni: form.alumni,
          researchAreas: form.research_areas,
          facilities: form.facilities,
          mobility: form.mobility,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Помилка збереження");
        return;
      }
      setMessage("Збережено. Кеш сайту оновлено.");
    } catch {
      setError("Мережева помилка");
    } finally {
      setSaving(false);
    }
  }

  const fields: { key: keyof typeof form; label: string; rows?: number }[] = [
    { key: "name", label: "Повна назва" },
    { key: "short_name", label: "Коротка назва" },
    { key: "description", label: "Опис (мега-меню)", rows: 3 },
    { key: "dean", label: "Декан", rows: 2 },
    { key: "founded_note", label: "Про заснування", rows: 2 },
    { key: "scale", label: "Масштаб", rows: 2 },
    { key: "alumni", label: "Випускники", rows: 2 },
    { key: "research_areas", label: "Дослідження", rows: 2 },
    { key: "facilities", label: "Інфраструктура", rows: 4 },
    { key: "mobility", label: "Мобільність", rows: 4 },
  ];

  return (
    <div className="space-y-8">
      <form onSubmit={onSubmit} className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Факультет</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {fields.map(({ key, label, rows }) => (
              <div key={key} className="space-y-1.5">
                <Label htmlFor={key}>{label}</Label>
                {rows ? (
                  <textarea
                    id={key}
                    value={form[key]}
                    onChange={(e) => setField(key, e.target.value)}
                    rows={rows}
                    className="w-full rounded-lg border border-input bg-transparent px-2.5 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                  />
                ) : (
                  <Input
                    id={key}
                    value={form[key]}
                    onChange={(e) => setField(key, e.target.value)}
                    className="min-h-11"
                  />
                )}
              </div>
            ))}
            {error && (
              <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {error}
              </p>
            )}
            {message && (
              <p className="rounded-lg bg-primary/10 px-3 py-2 text-sm text-primary">
                {message}
              </p>
            )}
            <Button type="submit" disabled={saving} className="min-h-11">
              {saving ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Збереження…
                </>
              ) : (
                "Зберегти факультет"
              )}
            </Button>
          </CardContent>
        </Card>
      </form>

      <CloneQuizButton facultySlug={slug} />

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Кафедри</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {departments.map((d) => (
            <Link
              key={d.id}
              href={`/admin/content/${slug}/departments/${d.id}`}
              className={cn(
                buttonVariants({ variant: "outline" }),
                "h-auto min-h-11 w-full justify-start py-3 whitespace-normal",
              )}
            >
              {d.name}
            </Link>
          ))}
          <Link
            href={`/admin/content/${slug}/quiz`}
            className={cn(buttonVariants(), "mt-4 min-h-11")}
          >
            Редактор опитувальника
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
