import { NextResponse } from "next/server";
import { getCurrentAdminProfile } from "@/lib/auth/admin";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

export async function GET(request: Request) {
  const ctx = await getCurrentAdminProfile(request);
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = getSupabaseAdmin();
  let query = admin
    .from("faculties")
    .select("slug, name, short_name, description, sort_order")
    .order("sort_order", { ascending: true });

  if (ctx.profile.role === "faculty_admin") {
    query = query.eq("slug", ctx.profile.faculty_slug!);
  }

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ faculties: data ?? [] });
}
