import Link from "next/link";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata = { title: "Доска объявлений" };

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="ru">
      <body>
        <nav aria-label="Основная навигация">
          <Link href="/">Доска объявлений</Link>
          <Link href="/backoffice">Бэкофис</Link>
        </nav>
        <main>{children}</main>
      </body>
    </html>
  );
}
