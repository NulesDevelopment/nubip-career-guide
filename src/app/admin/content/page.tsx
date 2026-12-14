import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { PageLoading } from "@/components/PageLoading";
import { getCurrentAdminProfile } from "@/lib/auth/admin";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const metadata = { title: "Контент" };
export const instant = false;

async function ContentList() {
  const ctx = await getCurrentAdminProfile();
  if (!ctx) redirect("/admin/login");

  const admin = getSupabaseAdmin();
  let query = admin
    .from("faculties")
    .select("slug, name, short_name, description")
    .order("sort_order");
  if (ctx.profile.role === "faculty_admin") {
    query = query.eq("slug", ctx.profile.faculty_slug!);
  }
  const { data: faculties, error } = await query;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          Контент факультетів
        </h1>
        <p className="mt-1 text-muted-foreground">
          Редагування описів, кафедр, програм і опитувальника. Дані в Supabase.
        </p>
      </div>

      {error && (
        <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error.message}. Переконайтесь, що виконано schema-content.sql і{" "}
          <code className="text-xs">npm run seed:content</code>.
        </p>
      )}

      <ul className="space-y-3">
        {(faculties ?? []).map((f) => (
          <li key={f.slug}>
            <Card>
              <CardHeader className="flex flex-row items-start justify-between gap-4 space-y-0">
                <div>
                  <CardTitle className="text-lg">
                    {f.short_name} — {f.name}
                  </CardTitle>
                  <CardDescription className="mt-1 line-clamp-2">
                    {f.description}
                  </CardDescription>
                </div>
                <Link
                  href={`/admin/content/${f.slug}`}
                  className={cn(buttonVariants(), "min-h-10 shrink-0")}
                >
                  Редагувати
                </Link>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-2 text-sm">
                <Link
                  href={`/admin/content/${f.slug}/quiz`}
                  className={cn(buttonVariants({ variant: "outline" }), "min-h-9")}
                >
                  Опитувальник
                </Link>
                <Link
                  href={`/faculties/${f.slug}`}
                  className={cn(buttonVariants({ variant: "ghost" }), "min-h-9")}
                >
                  На сайті →
                </Link>
              </CardContent>
            </Card>
          </li>
        ))}
      </ul>

      {!error && (faculties ?? []).length === 0 && (
        <p className="text-sm text-muted-foreground">
          Порожньо. Виконайте SQL з <code>supabase/schema-content.sql</code> і{" "}
          <code>npm run seed:content</code>.
        </p>
      )}
    </div>
  );
}

export default function AdminContentPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <ContentList />
    </Suspense>
  );
}
