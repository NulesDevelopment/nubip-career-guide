import { Suspense } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { DepartmentContentForm } from "@/components/admin/DepartmentContentForm";
import { PageLoading } from "@/components/PageLoading";
import { getCurrentAdminProfile } from "@/lib/auth/admin";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const instant = false;

async function DeptEdit({
  slug,
  id,
}: {
  slug: string;
  id: string;
}) {
  const ctx = await getCurrentAdminProfile();
  if (!ctx) redirect("/admin/login");
  if (
    ctx.profile.role === "faculty_admin" &&
    ctx.profile.faculty_slug !== slug
  ) {
    redirect("/admin/content");
  }

  const admin = getSupabaseAdmin();
  const { data: department } = await admin
    .from("departments")
    .select("*")
    .eq("id", id)
    .eq("faculty_slug", slug)
    .maybeSingle();
  if (!department) notFound();

  const { data: programs } = await admin
    .from("programs")
    .select("*")
    .eq("department_id", id)
    .order("sort_order");

  const initialPrograms = (programs ?? []).map((p) => ({
    id: p.id as string,
    code: p.code as string,
    name: p.name as string,
    anchor: p.anchor as string,
    specialtyTitle: (p.specialty_title as string) ?? "",
    qualification: (p.qualification as string) ?? "",
    guarantor: (p.guarantor as string) ?? "",
    shortDescription: p.short_description as string,
    sections: p.sections as {
      overview: string;
      advantages: string;
      career: string;
      curriculum: string;
    },
  }));

  return (
    <div className="space-y-6">
      <div>
        <Link
          href={`/admin/content/${slug}`}
          className={cn(buttonVariants({ variant: "ghost" }), "mb-2 min-h-9 px-0")}
        >
          ← До факультету
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          {department.name}
        </h1>
      </div>
      <DepartmentContentForm
        facultySlug={slug}
        departmentId={id}
        initialName={department.name}
        initialDescription={department.description}
        initialPrograms={initialPrograms}
      />
    </div>
  );
}

export default async function AdminDepartmentPage({
  params,
}: {
  params: Promise<{ slug: string; id: string }>;
}) {
  const { slug, id } = await params;
  return (
    <Suspense fallback={<PageLoading />}>
      <DeptEdit slug={slug} id={id} />
    </Suspense>
  );
}
