import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function NotFound() {
  return (
    <div className="space-y-4 py-16 text-center">
      <h1 className="text-3xl font-semibold tracking-tight">
        Сторінку не знайдено
      </h1>
      <p className="text-muted-foreground">
        Можливо, посилання застаріле або факультет ще не додано.
      </p>
      <Link href="/" className={cn(buttonVariants(), "min-h-11")}>
        На головну
      </Link>
    </div>
  );
}
