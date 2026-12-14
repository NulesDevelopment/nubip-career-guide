import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { cn } from "@/lib/utils";
import "./globals.css";

const inter = Inter({
  subsets: ["latin", "cyrillic"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "НУБіП Career Guide",
    template: "%s · НУБіП Career Guide",
  },
  description:
    "Профорієнтаційний гід для абітурієнтів НУБіП: спеціальності факультетів і короткий тест з рекомендаціями.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="uk" className={cn("h-full antialiased", inter.variable)}>
      <body className="flex min-h-full flex-col font-sans">{children}</body>
    </html>
  );
}
