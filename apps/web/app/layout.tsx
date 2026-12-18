import { currentUser } from "../lib/session";
import { logout } from "./(auth)/actions";
import Link from "next/link";
import { Settings, Tickets } from "lucide-react";
import type { ReactNode } from "react";
import "@fontsource-variable/inter";
import "./globals.css";

export const metadata = { title: "Местно — доска объявлений" };

export default async function Layout({ children }: { children: ReactNode }) {
  const user = await currentUser();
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
            <div className="account">
              {user ? (
                <>
                  {user.role === "ADMIN"
                    ? <Link className="editor" href="/backoffice"><Settings size={17} />Бэкофис</Link>
                    : <span className="username" title={user.name}>{user.name}</span>}
                  <form action={logout}><button>Выйти</button></form>
                </>
              ) : (
                <>
                  <Link href="/login">Войти</Link>
                  <Link className="editor" href="/register">Регистрация</Link>
                </>
              )}
            </div>
          </nav>
        </header>
        <main>{children}</main>
      </body>
    </html>
  );
}
