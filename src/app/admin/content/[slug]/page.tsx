import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { FacultyContentForm } from "@/components/admin/FacultyContentForm";
import { PageLoading } from "@/components/PageLoading";
import { getCurrentAdminProfile } from "@/lib/auth/admin";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

export const instant = false;

async function FacultyEdit({ slug }: { slug: string }) {
  const ctx = await getCurrentAdminProfile();
  if (!ctx) redirect("/admin/login");
  if (
    ctx.profile.role === "faculty_admin" &&
    ctx.profile.faculty_slug !== slug
  ) {
    redirect("/admin/content");
  }

  const admin = getSupabaseAdmin();
  const { data: faculty } = await admin
    .from("faculties")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();
  if (!faculty) notFound();

  const { data: departments } = await admin
    .from("departments")
    .select("id, name, description")
    .eq("faculty_slug", slug)
    .order("sort_order");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          {faculty.short_name}
        </h1>
        <p className="mt-1 text-muted-foreground">{faculty.name}</p>
      </div>
      <FacultyContentForm
        slug={slug}
        initial={{
          name: faculty.name,
          short_name: faculty.short_name,
          description: faculty.description,
          dean: faculty.dean,
          founded_note: faculty.founded_note,
          scale: faculty.scale,
          alumni: faculty.alumni,
          research_areas: faculty.research_areas,
          facilities: faculty.facilities,
          mobility: faculty.mobility,
        }}
        departments={departments ?? []}
      />
    </div>
  );
}

export default async function AdminFacultyPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return (
    <Suspense fallback={<PageLoading />}>
      <FacultyEdit slug={slug} />
    </Suspense>
  );
}
