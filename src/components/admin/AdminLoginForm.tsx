"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export function AdminLoginForm({ nextPath }: { nextPath?: string }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const supabase = createSupabaseBrowserClient();
      const { data: signData, error: signError } =
        await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

      if (signError) {
        setError(signError.message);
        setLoading(false);
        return;
      }

      const accessToken = signData.session?.access_token;
      const me = await fetch("/api/admin/me", {
        headers: accessToken
          ? { Authorization: `Bearer ${accessToken}` }
          : undefined,
      });
      const meData = (await me.json()) as {
        error?: string;
        code?: string;
        userId?: string;
      };
      if (!me.ok) {
        await supabase.auth.signOut();
        if (meData.code === "no_profile" && meData.userId) {
          setError(
            `Auth ок, але немає рядка в profiles. У SQL Editor: insert into public.profiles (id, role, faculty_slug) values ('${meData.userId}', 'super_admin', null);`,
          );
        } else {
          setError(meData.error ?? "Немає доступу адміна");
        }
        setLoading(false);
        return;
      }

      const dest =
        nextPath && nextPath.startsWith("/admin") ? nextPath : "/admin";
      router.replace(dest);
      router.refresh();
    } catch {
      setError("Мережева помилка");
      setLoading(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Email і пароль</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="min-h-11"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">Пароль</Label>
            <Input
              id="password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="min-h-11"
            />
          </div>
          {error && (
            <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          )}
          <Button type="submit" disabled={loading} className="min-h-11 w-full">
            {loading ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Вхід…
              </>
            ) : (
              "Увійти"
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
