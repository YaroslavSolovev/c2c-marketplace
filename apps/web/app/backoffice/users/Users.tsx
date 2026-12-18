"use client";

import { useState } from "react";
import { setBlocked } from "./block";
import styles from "../editor.module.css";

export type Account = { id: number; name: string; email: string; blocked: boolean };

export default function Users({ users }: { users: Account[] }) {
  const [search, setSearch] = useState("");
  const [pending, setPending] = useState<number | null>(null);
  const [error, setError] = useState(false);
  const query = search.trim().toLowerCase();
  const matches = users.filter(user =>
    user.name.toLowerCase().includes(query) || user.email.toLowerCase().includes(query)
  );

  async function toggle(user: Account) {
    const action = user.blocked ? "Разблокировать" : "Заблокировать";
    const details = user.blocked
      ? "Пользователь сможет снова войти. Его объявления вернутся в каталог."
      : "Все сеансы завершатся. Объявления будут скрыты, а переписка сохранится.";
    if (!window.confirm(`${action} пользователя ${user.name} (${user.email})?\n\n${details}`)) return;

    setPending(user.id);
    setError(false);
    const ok = await setBlocked(user.id, !user.blocked).catch(() => false);
    setError(!ok);
    setPending(null);
  }

  return (
    <>
      <input type="search" className={styles.search} aria-label="Поиск пользователей"
        placeholder="Имя или почта" value={search} onChange={event => setSearch(event.target.value)} />
      {error && <p role="alert" className={styles.error}>Не удалось изменить статус. Обновите страницу.</p>}
      {!matches.length && <p>Пользователи не найдены.</p>}
      <ul className={styles.list}>
        {matches.map(user => (
          <li key={user.id}>
            <div>
              <b>{user.name}</b>
              <p>{user.email}</p>
              <p className={user.blocked ? styles.error : styles.success}>
                {user.blocked ? "Заблокирован" : "Активен"}
              </p>
            </div>
            <button type="button" className={user.blocked ? styles.add : styles.deleteButton}
              disabled={pending !== null} onClick={() => toggle(user)}>
              {pending === user.id ? "Сохраняем…" : user.blocked ? "Разблокировать" : "Заблокировать"}
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}
