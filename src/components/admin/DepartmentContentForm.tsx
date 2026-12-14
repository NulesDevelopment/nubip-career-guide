"use client";

import { useState, type FormEvent } from "react";
import { Loader2 } from "lucide-react";
import { adminFetch } from "@/lib/admin-fetch";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type ProgramForm = {
  id: string;
  code: string;
  name: string;
  anchor: string;
  specialtyTitle: string;
  qualification: string;
  guarantor: string;
  shortDescription: string;
  sections: {
    overview: string;
    advantages: string;
    career: string;
    curriculum: string;
  };
};

export function DepartmentContentForm({
  facultySlug,
  departmentId,
  initialName,
  initialDescription,
  initialPrograms,
}: {
  facultySlug: string;
  departmentId: string;
  initialName: string;
  initialDescription: string;
  initialPrograms: ProgramForm[];
}) {
  const [name, setName] = useState(initialName);
  const [description, setDescription] = useState(initialDescription);
  const [programs, setPrograms] = useState(initialPrograms);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function updateProgram(index: number, patch: Partial<ProgramForm>) {
    setPrograms((prev) =>
      prev.map((p, i) => (i === index ? { ...p, ...patch } : p)),
    );
  }

  function updateSection(
    index: number,
    key: keyof ProgramForm["sections"],
    value: string,
  ) {
    setPrograms((prev) =>
      prev.map((p, i) =>
        i === index
          ? { ...p, sections: { ...p.sections, [key]: value } }
          : p,
      ),
    );
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      const res = await adminFetch(
        `/api/admin/content/faculties/${facultySlug}/departments/${departmentId}`,
        {
          method: "PATCH",
          body: JSON.stringify({
            name,
            description,
            programs: programs.map((p) => ({
              ...p,
              specialtyTitle: p.specialtyTitle || null,
              qualification: p.qualification || null,
              guarantor: p.guarantor || null,
            })),
          }),
        },
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Помилка");
        return;
      }
      setMessage("Збережено. Кеш сайту оновлено.");
    } catch {
      setError("Мережева помилка");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Кафедра</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="dept-name">Назва</Label>
            <Input
              id="dept-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="min-h-11"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="dept-desc">Опис</Label>
            <textarea
              id="dept-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={4}
              className="w-full rounded-lg border border-input bg-transparent px-2.5 py-2 text-sm"
            />
          </div>
        </CardContent>
      </Card>

      {programs.map((p, index) => (
        <Card key={p.id}>
          <CardHeader>
            <CardTitle className="text-lg">
              Програма {p.code} — {p.name}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {(
              [
                ["code", "Код"],
                ["name", "Назва"],
                ["anchor", "Якір"],
                ["specialtyTitle", "Спеціальність (опц.)"],
                ["qualification", "Кваліфікація"],
                ["guarantor", "Гарант"],
              ] as const
            ).map(([key, label]) => (
              <div key={key} className="space-y-1.5">
                <Label>{label}</Label>
                <Input
                  value={p[key]}
                  onChange={(e) =>
                    updateProgram(index, { [key]: e.target.value })
                  }
                  className="min-h-10"
                />
              </div>
            ))}
            <div className="space-y-1.5">
              <Label>Короткий опис</Label>
              <textarea
                value={p.shortDescription}
                onChange={(e) =>
                  updateProgram(index, { shortDescription: e.target.value })
                }
                rows={2}
                className="w-full rounded-lg border border-input bg-transparent px-2.5 py-2 text-sm"
              />
            </div>
            {(
              [
                ["overview", "Огляд"],
                ["advantages", "Переваги"],
                ["career", "Кар'єра"],
                ["curriculum", "Програма навчання"],
              ] as const
            ).map(([key, label]) => (
              <div key={key} className="space-y-1.5">
                <Label>{label}</Label>
                <textarea
                  value={p.sections[key]}
                  onChange={(e) => updateSection(index, key, e.target.value)}
                  rows={3}
                  className="w-full rounded-lg border border-input bg-transparent px-2.5 py-2 text-sm"
                />
              </div>
            ))}
          </CardContent>
        </Card>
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
          "Зберегти кафедру та програми"
        )}
      </Button>
    </form>
  );
}
