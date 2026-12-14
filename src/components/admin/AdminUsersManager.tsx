"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Loader2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { AdminRole, AdminUserRow } from "@/lib/supabase/types";

type FacultyOption = { slug: string; shortName: string };

export function AdminUsersManager({
  faculties,
}: {
  faculties: FacultyOption[];
}) {
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);

  const [email, setEmail] = useState("");
  const [role, setRole] = useState<AdminRole>("faculty_admin");
  const [facultySlug, setFacultySlug] = useState(faculties[0]?.slug ?? "");
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setListError(null);
    try {
      const res = await fetch("/api/admin/users");
      const data = (await res.json()) as { users?: AdminUserRow[]; error?: string };
      if (!res.ok) {
        setListError(data.error ?? "Не вдалося завантажити список");
        setUsers([]);
        return;
      }
      setUsers(data.users ?? []);
    } catch {
      setListError("Мережева помилка");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  async function onCreate(event: FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setFormError(null);
    setFormSuccess(null);

    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          role,
          facultySlug: role === "faculty_admin" ? facultySlug : null,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setFormError(data.error ?? "Не вдалося додати адміна");
        return;
      }
      setFormSuccess(
        "Запрошення надіслано. Користувач отримає лист від Supabase Auth із посиланням для встановлення пароля.",
      );
      setEmail("");
      await loadUsers();
    } catch {
      setFormError("Мережева помилка");
    } finally {
      setSubmitting(false);
    }
  }

  async function onUpdate(
    id: string,
    nextRole: AdminRole,
    nextFaculty: string | null,
  ) {
    setListError(null);
    const res = await fetch(`/api/admin/users/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        role: nextRole,
        facultySlug: nextRole === "faculty_admin" ? nextFaculty : null,
      }),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      setListError(data.error ?? "Не вдалося оновити");
      return;
    }
    await loadUsers();
  }

  async function onDelete(id: string, userEmail: string) {
    if (!window.confirm(`Видалити доступ для ${userEmail}?`)) return;
    setListError(null);
    const res = await fetch(`/api/admin/users/${id}`, { method: "DELETE" });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      setListError(data.error ?? "Не вдалося видалити");
      return;
    }
    await loadUsers();
  }

  return (
    <div className="space-y-8">
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Додати адміна</CardTitle>
          <CardDescription>
            Надішле invite-лист через Supabase Auth; пароль людина задає сама.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={onCreate} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="invite-email">Email</Label>
              <Input
                id="invite-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="min-h-11"
                placeholder="dekan@nubip.edu.ua"
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="invite-role">Роль</Label>
                <select
                  id="invite-role"
                  value={role}
                  onChange={(e) => setRole(e.target.value as AdminRole)}
                  className="flex h-11 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  <option value="faculty_admin">faculty_admin</option>
                  <option value="super_admin">super_admin</option>
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="invite-faculty">Факультет</Label>
                <select
                  id="invite-faculty"
                  value={facultySlug}
                  disabled={role !== "faculty_admin"}
                  onChange={(e) => setFacultySlug(e.target.value)}
                  required={role === "faculty_admin"}
                  className="flex h-11 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50"
                >
                  {faculties.map((f) => (
                    <option key={f.slug} value={f.slug}>
                      {f.shortName} ({f.slug})
                    </option>
                  ))}
                </select>
              </div>
            </div>
            {formError && (
              <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {formError}
              </p>
            )}
            {formSuccess && (
              <p className="rounded-lg bg-primary/10 px-3 py-2 text-sm text-primary">
                {formSuccess}
              </p>
            )}
            <Button type="submit" disabled={submitting} className="min-h-11">
              {submitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Надсилаємо…
                </>
              ) : (
                "Надіслати запрошення"
              )}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Поточні адміни</CardTitle>
          <CardDescription>
            Дані з profiles + email з auth.users.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {listError && (
            <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {listError}
            </p>
          )}
          {loading ? (
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" />
              Завантаження…
            </p>
          ) : users.length === 0 ? (
            <p className="text-sm text-muted-foreground">Поки немає записів.</p>
          ) : (
            <ul className="space-y-3">
              {users.map((user) => (
                <AdminUserRowEditor
                  key={user.id}
                  user={user}
                  faculties={faculties}
                  onSave={onUpdate}
                  onDelete={onDelete}
                />
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function AdminUserRowEditor({
  user,
  faculties,
  onSave,
  onDelete,
}: {
  user: AdminUserRow;
  faculties: FacultyOption[];
  onSave: (
    id: string,
    role: AdminRole,
    facultySlug: string | null,
  ) => Promise<void>;
  onDelete: (id: string, email: string) => Promise<void>;
}) {
  const [role, setRole] = useState<AdminRole>(user.role);
  const [facultySlug, setFacultySlug] = useState(
    user.faculty_slug ?? faculties[0]?.slug ?? "",
  );
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setRole(user.role);
    setFacultySlug(user.faculty_slug ?? faculties[0]?.slug ?? "");
  }, [user, faculties]);

  const dirty =
    role !== user.role ||
    (role === "faculty_admin"
      ? facultySlug !== (user.faculty_slug ?? "")
      : user.faculty_slug !== null);

  return (
    <li className="rounded-xl border border-border bg-background p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0 space-y-3 sm:flex-1">
          <p className="truncate font-medium text-foreground">{user.email}</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label className="text-xs">Роль</Label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as AdminRole)}
                className="flex h-10 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm"
              >
                <option value="faculty_admin">faculty_admin</option>
                <option value="super_admin">super_admin</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Факультет</Label>
              <select
                value={facultySlug}
                disabled={role !== "faculty_admin"}
                onChange={(e) => setFacultySlug(e.target.value)}
                className="flex h-10 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm disabled:opacity-50"
              >
                {faculties.map((f) => (
                  <option key={f.slug} value={f.slug}>
                    {f.shortName}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
        <div className="flex shrink-0 gap-2">
          <Button
            type="button"
            variant="secondary"
            className="min-h-10"
            disabled={!dirty || saving}
            onClick={async () => {
              setSaving(true);
              await onSave(
                user.id,
                role,
                role === "faculty_admin" ? facultySlug : null,
              );
              setSaving(false);
            }}
          >
            {saving ? <Loader2 className="size-4 animate-spin" /> : "Зберегти"}
          </Button>
          <Button
            type="button"
            variant="outline"
            className="min-h-10 text-destructive hover:text-destructive"
            onClick={() => onDelete(user.id, user.email)}
          >
            <Trash2 className="size-4" />
          </Button>
        </div>
      </div>
    </li>
  );
}
