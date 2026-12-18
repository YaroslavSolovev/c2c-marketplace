"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { Heart } from "lucide-react";
import Link from "next/link";
import { changeFavorite } from "./changeFavorite";

type Account = { id: number; favoriteIds: number[] };
const AccountContext = createContext<Account | null>(null);

export function AccountProvider({ account, children }: { account: Account | null; children: ReactNode }) {
  return <AccountContext.Provider value={account}>{children}</AccountContext.Provider>;
}

export default function FavoriteButton({ id, ownerId, full = false }: {
  id: number; ownerId: number | null; full?: boolean;
}) {
  const user = useContext(AccountContext);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);
  const className = full ? "heart fullHeart" : "heart";
  if (!user) return (
    <Link href={"/login?favorite=" + id} className={className} aria-label="Войти, чтобы добавить в избранное">
      <Heart size={20} />{full && "В избранное"}
    </Link>
  );
  if (ownerId === user.id) {
    return full ? <Link className="editMine" href={`/profile?edit=${id}`}>Редактировать</Link> : null;
  }

  const saved = user.favoriteIds.includes(id);
  async function toggle() {
    setPending(true);
    setError(false);
    try {
      const status = await changeFavorite(id, !saved);
      if (status === 401) window.location.assign("/login?favorite=" + id);
      else if (status !== 204) setError(true);
    } catch {
      setError(true);
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <button type="button" className={className} disabled={pending} onClick={toggle}
        aria-pressed={saved} aria-label={saved ? "Убрать из избранного" : "Добавить в избранное"}>
        <Heart size={20} fill={saved ? "currentColor" : "none"} />
        {full && (saved ? "В избранном" : "В избранное")}
      </button>
      {error && <p role="alert">Не удалось обновить избранное. Повторите попытку.</p>}
    </>
  );
}
