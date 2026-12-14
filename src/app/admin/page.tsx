import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Users } from "lucide-react";
import { PageLoading } from "@/components/PageLoading";
import { getCurrentAdminProfile } from "@/lib/auth/admin";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

export const metadata = {
  title: "Адмінка",
};

export const instant = false;

async function AdminHomeContent() {
  const ctx = await getCurrentAdminProfile();
  if (!ctx) redirect("/admin/login");

  const isSuper = ctx.profile.role === "super_admin";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          Огляд
        </h1>
        <p className="mt-1 text-muted-foreground">
          Керування доступом і статистикою проходжень (статистика — наступний
          крок).
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Контент</CardTitle>
          <CardDescription>
            Факультети, кафедри, програми та опитувальник у Supabase.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Link
            href="/admin/content"
            className={cn(buttonVariants(), "min-h-11")}
          >
            Відкрити контент
          </Link>
        </CardContent>
      </Card>

      {isSuper ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Адміністратори</CardTitle>
            <CardDescription>
              Запрошення, ролі та факультети. Доступно лише super_admin.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link
              href="/admin/users"
              className={cn(buttonVariants(), "min-h-11")}
            >
              <Users className="size-4" />
              Керувати адмінами
            </Link>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Ваш доступ</CardTitle>
            <CardDescription>
              Роль faculty_admin для факультету «{ctx.profile.faculty_slug}».
              Керування користувачами недоступне.
            </CardDescription>
          </CardHeader>
        </Card>
      )}
    </div>
  );
}

export default function AdminHomePage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <AdminHomeContent />
    </Suspense>
  );
}
