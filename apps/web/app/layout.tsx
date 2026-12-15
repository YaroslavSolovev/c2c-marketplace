import Link from "next/link";
import { Settings, Tickets } from "lucide-react";
import type { ReactNode } from "react";
import "@fontsource-variable/inter";
import "./globals.css";

export const metadata = { title: "Местно — доска объявлений" };

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="ru">
      <body>
        <header>
          <nav aria-label="Основная навигация">
            <Link className="brand" href="/listings"><Tickets size={32} />Местно</Link>
            <div className="menu">
              <Link href="/listings">Объявления</Link>
              <Link href="/categories">Категории</Link>
              <Link href="/cities">Города</Link>
            </div>
            <Link className="editor" href="/backoffice"><Settings size={17} />Бэкофис</Link>
          </nav>
        </header>
        <main>{children}</main>
      </body>
    </html>
  );
}
