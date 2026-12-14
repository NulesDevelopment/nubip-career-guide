import Link from "next/link";
import { FileText, Shield, Users } from "lucide-react";
import type { AdminProfile } from "@/lib/supabase/types";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { AdminSignOutButton } from "@/components/admin/AdminSignOutButton";

export function AdminShell({
  children,
  profile,
  email,
}: {
  children: React.ReactNode;
  profile: AdminProfile;
  email?: string;
}) {
  const isSuper = profile.role === "super_admin";

  return (
    <div className="flex min-h-full flex-col bg-muted/30">
      <header className="border-b border-border bg-background">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <Shield className="size-5 shrink-0 text-primary" />
            <div className="min-w-0">
              <p className="truncate font-semibold text-foreground">
                Адмінка Career Guide
              </p>
              <p className="truncate text-xs text-muted-foreground">
                {email ?? "—"} ·{" "}
                {isSuper
                  ? "super_admin"
                  : `faculty_admin (${profile.faculty_slug})`}
              </p>
            </div>
          </div>
          <nav className="flex flex-wrap items-center gap-2">
            <Link
              href="/admin"
              className={cn(buttonVariants({ variant: "ghost" }), "min-h-10")}
            >
              Огляд
            </Link>
            <Link
              href="/admin/content"
              className={cn(buttonVariants({ variant: "ghost" }), "min-h-10")}
            >
              <FileText className="size-4" />
              Контент
            </Link>
            {isSuper && (
              <Link
                href="/admin/users"
                className={cn(buttonVariants({ variant: "ghost" }), "min-h-10")}
              >
                <Users className="size-4" />
                Адміни
              </Link>
            )}
            <AdminSignOutButton />
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6">
        {children}
      </main>
    </div>
  );
}
