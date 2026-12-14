import Image from "next/image";

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-border bg-card">
      <div className="mx-auto flex max-w-5xl flex-col gap-4 px-4 py-8 text-sm sm:flex-row sm:items-start sm:gap-6 sm:px-6">
        <Image
          src="/brand/nubip-logo.png"
          alt="Логотип НУБіП України"
          width={40}
          height={53}
          className="h-11 w-auto"
        />
        <div className="space-y-2 text-muted-foreground">
          <p className="font-semibold text-foreground">НУБіП Career Guide</p>
          <p className="max-w-xl leading-relaxed">
            Профорієнтаційний гід для абітурієнтів Національного університету
            біоресурсів і природокористування України.
          </p>
          <p className="text-xs">
            Офіційна символіка —{" "}
            <a
              href="https://nubip.edu.ua/university-symbols"
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary underline-offset-2 hover:underline"
            >
              nubip.edu.ua/university-symbols
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
