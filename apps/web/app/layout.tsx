import { readSession } from "../lib/session";
import { logout } from "./(auth)/actions";
import Link from "next/link";
import { AccountProvider } from "./favorites/FavoriteButton";
import { MessageCircle, Settings, Heart, UserRound } from "lucide-react";
import type { ReactNode } from "react";
import "@fontsource-variable/inter";
import "./globals.css";

export const metadata = { title: { default: "c2c marketplace", template: "%s · c2c marketplace" } };

export default async function Layout({ children }: { children: ReactNode }) {
  const user = await readSession() ?? null;
  return (
    <html lang="ru">
      <body>
        <header>
          <nav aria-label="Основная навигация">
            <Link className="brand" href="/listings">c2c marketplace</Link>
            <div className="menu">
              <Link href="/listings">Объявления</Link>
              <Link href="/categories">Категории</Link>
              <Link href="/cities">Города</Link>
            </div>
            <div className="account">
              <Link className="accountLink" href="/favorites" aria-label="Избранное" title="Избранное"><Heart size={20} /></Link>
              {user ? (
                <>
                  <Link className="accountLink" href="/chats" aria-label="Сообщения" title="Сообщения"><MessageCircle size={20} /></Link>
                  {user.role === "ADMIN" && <Link className="editor" href="/backoffice" aria-label="Бэкофис"><Settings size={17} /><span>Бэкофис</span></Link>}
                  <Link className="accountLink" href="/profile" aria-label="Личный кабинет" title="Личный кабинет">
                    <UserRound size={19} /><span className="username">{user.name}</span>
                  </Link>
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
        <AccountProvider account={user && { id: user.id, favoriteIds: user.favoriteIds }}>
          <main>{children}</main>
        </AccountProvider>
      </body>
    </html>
  );
}
