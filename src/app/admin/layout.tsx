import { Suspense } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { PageLoading } from "@/components/PageLoading";
import { getCurrentAdminProfile } from "@/lib/auth/admin";

/** Адмінка залежить від cookies сесії — не вимагаємо instant shell. */
export const instant = false;

async function AdminLayoutInner({ children }: { children: React.ReactNode }) {
  const ctx = await getCurrentAdminProfile();

  if (!ctx) {
    return <>{children}</>;
  }

  return (
    <AdminShell profile={ctx.profile} email={ctx.email}>
      {children}
    </AdminShell>
  );
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<PageLoading />}>
      <AdminLayoutInner>{children}</AdminLayoutInner>
    </Suspense>
  );
}
