import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AdminLoginForm } from "@/components/admin/AdminLoginForm";
import { PageLoading } from "@/components/PageLoading";
import {
  getCurrentAdminProfile,
  isAdminAuthConfigured,
} from "@/lib/auth/admin";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata = {
  title: "Вхід в адмінку",
};

export const instant = false;

async function AdminLoginContent({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const params = await searchParams;

  if (!isAdminAuthConfigured()) {
    return (
      <div className="mx-auto flex min-h-full max-w-lg flex-col justify-center px-4 py-16">
        <Card className="border-destructive/30">
          <CardHeader>
            <CardTitle className="text-lg">Немає anon-ключа</CardTitle>
            <CardDescription className="text-base text-foreground/80">
              У <code className="text-sm">.env.local</code> порожній{" "}
              <code className="text-sm">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>.
              Відкрийте Supabase → Project Settings → API → скопіюйте{" "}
              <strong>anon</strong> / <strong>publishable</strong> ключ (не
              secret), вставте значення, збережіть файл і перезапустіть{" "}
              <code className="text-sm">next dev</code>.
            </CardDescription>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            Secret key уже є для сервера; для логіну в браузері потрібен саме
            публічний ключ.
          </CardContent>
        </Card>
      </div>
    );
  }

  const ctx = await getCurrentAdminProfile();
  if (ctx) {
    redirect(
      params.next && params.next.startsWith("/admin") ? params.next : "/admin",
    );
  }

  return (
    <div className="mx-auto flex min-h-full max-w-md flex-col justify-center px-4 py-16">
      <div className="mb-8 text-center">
        <h1 className="text-2xl font-semibold tracking-tight">
          Вхід в адмінку
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Лише для користувачів із записом у profiles.
        </p>
      </div>
      <AdminLoginForm nextPath={params.next} />
    </div>
  );
}

export default function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  return (
    <Suspense fallback={<PageLoading />}>
      <AdminLoginContent searchParams={searchParams} />
    </Suspense>
  );
}
