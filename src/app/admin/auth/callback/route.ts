import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/**
 * OAuth / invite callback: обмін code → session cookies.
 */
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const nextRaw = searchParams.get("next") ?? "/admin";
  const next = nextRaw.startsWith("/admin") ? nextRaw : "/admin";

  if (code) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      console.error("Auth callback error:", error);
      return NextResponse.redirect(
        `${origin}/admin/login?error=auth_callback`,
      );
    }
  }

  return NextResponse.redirect(`${origin}${next}`);
}
