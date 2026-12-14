"use client";

import { useState, type FormEvent } from "react";
import { CheckCircle2, Loader2, Mail } from "lucide-react";
import type { AnswerPathStep } from "@/data/types";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type ResultFormProps = {
  facultySlug: string;
  resultNodeId: string;
  answerPath: AnswerPathStep[];
};

type SubmitState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "success" }
  | { status: "error"; message: string };

export function ResultForm({
  facultySlug,
  resultNodeId,
  answerPath,
}: ResultFormProps) {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [state, setState] = useState<SubmitState>({ status: "idle" });

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setState({ status: "loading" });

    try {
      const response = await fetch("/api/quiz/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          facultySlug,
          resultNodeId,
          email: email.trim(),
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          answerPath,
        }),
      });

      const data = (await response.json()) as { error?: string };

      if (!response.ok) {
        setState({
          status: "error",
          message: data.error ?? "Не вдалося надіслати результат",
        });
        return;
      }

      setState({ status: "success" });
    } catch {
      setState({
        status: "error",
        message: "Мережева помилка. Спробуйте ще раз.",
      });
    }
  }

  if (state.status === "success") {
    return (
      <Card className="border-primary/20 bg-accent/40">
        <CardContent className="flex items-start gap-3 pt-1">
          <CheckCircle2 className="mt-0.5 size-6 shrink-0 text-primary" />
          <div>
            <p className="font-semibold text-foreground">Лист надіслано</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Перевірте скриньку <span className="font-medium text-foreground">{email}</span>{" "}
              — там результат із рекомендованими спеціальностями.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <Mail className="size-5 text-primary" />
          Отримати результат на пошту
        </CardTitle>
        <CardDescription>
          Вкажіть свої дані — надішлемо рекомендовані спеціальності на email.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="firstName">
                Ім&apos;я <span className="text-destructive">*</span>
              </Label>
              <Input
                id="firstName"
                name="firstName"
                required
                autoComplete="given-name"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                placeholder="Олена"
                className="min-h-11 text-base md:text-base"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="lastName">
                Прізвище <span className="text-destructive">*</span>
              </Label>
              <Input
                id="lastName"
                name="lastName"
                required
                autoComplete="family-name"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                placeholder="Коваленко"
                className="min-h-11 text-base md:text-base"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">
              Email <span className="text-destructive">*</span>
            </Label>
            <Input
              id="email"
              type="email"
              name="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="min-h-11 text-base md:text-base"
            />
          </div>

          {state.status === "error" && (
            <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {state.message}
            </p>
          )}

          <Button
            type="submit"
            disabled={state.status === "loading"}
            className="min-h-11 w-full sm:w-auto"
          >
            {state.status === "loading" ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Надсилаємо…
              </>
            ) : (
              "Надіслати результат"
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
