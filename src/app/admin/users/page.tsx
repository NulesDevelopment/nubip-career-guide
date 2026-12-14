import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AdminUsersManager } from "@/components/admin/AdminUsersManager";
import { PageLoading } from "@/components/PageLoading";
import { getAllFaculties } from "@/data/faculties/loader";
import { getCurrentAdminProfile } from "@/lib/auth/admin";

export const metadata = {
  title: "Керування адмінами",
};

export const instant = false;

async function AdminUsersContent() {
  const ctx = await getCurrentAdminProfile();
  if (!ctx) redirect("/admin/login");
  if (ctx.profile.role !== "super_admin") redirect("/admin");

  const faculties = await getAllFaculties();
  const options = faculties.map((f) => ({
    slug: f.info.slug,
    shortName: f.info.shortName,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          Керування адмінами
        </h1>
        <p className="mt-1 text-muted-foreground">
          Запрошення нових адміністраторів і зміна ролей. Лише super_admin.
        </p>
      </div>
      <AdminUsersManager faculties={options} />
    </div>
  );
}

export default function AdminUsersPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <AdminUsersContent />
    </Suspense>
  );
}
