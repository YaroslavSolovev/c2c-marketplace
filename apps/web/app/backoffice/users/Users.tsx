"use client";

import { useRef, useState } from "react";
import { setBlocked } from "./block";
import styles from "../editor.module.css";

export type Account = { id: number; name: string; email: string; blocked: boolean; blockReason: string | null };

export default function Users({ users }: { users: Account[] }) {
  const [search, setSearch] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const [selected, setSelected] = useState<Account | null>(null);
  const [reason, setReason] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);
  const query = search.trim().toLowerCase();
  const matches = users.filter(user =>
    user.name.toLowerCase().includes(query) || user.email.toLowerCase().includes(query)
  );

  function open(user: Account) {
    setSelected(user);
    setReason("");
    setError(false);
    dialog.current?.showModal();
  }

  async function submit() {
    if (!selected || pending || (!selected.blocked && !reason.trim())) return;
    setPending(true);
    setError(false);
    const ok = await setBlocked(selected.id, !selected.blocked, selected.blocked ? undefined : reason.trim())
      .catch(() => false);
    setPending(false);
    if (ok) dialog.current?.close();
    else setError(true);
  }

  return (
    <>
      <input type="search" className={styles.search} aria-label="Поиск пользователей"
        placeholder="Имя или почта" value={search} onChange={event => setSearch(event.target.value)} />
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
              {user.blocked && user.blockReason && <p>Причина: {user.blockReason}</p>}
            </div>
            <button type="button" className={user.blocked ? styles.add : styles.deleteButton}
              onClick={() => open(user)}>
              {user.blocked ? "Разблокировать" : "Заблокировать"}
            </button>
          </li>
        ))}
      </ul>
      <dialog ref={dialog} aria-labelledby="account-action" onCancel={event => {
        if (pending) event.preventDefault();
      }}>
        {selected && (
          <form className={styles.form} onSubmit={event => { event.preventDefault(); submit(); }}>
            <h2 id="account-action">{selected.blocked ? "Разблокировать" : "Заблокировать"} пользователя?</h2>
            <p>{selected.name} · {selected.email}</p>
            {selected.blocked ? (
              <p>Пользователь сможет снова войти. Его объявления вернутся в каталог.</p>
            ) : (
              <>
                <p>Все сеансы завершатся. Объявления будут скрыты, а переписка сохранится.</p>
                <label>Причина блокировки
                  <textarea rows={4} required maxLength={500} value={reason} disabled={pending}
                    onChange={event => setReason(event.target.value)} aria-describedby="reason-hint" />
                </label>
                <small id="reason-hint">Пользователь увидит причину при входе. {reason.length}/500</small>
              </>
            )}
            {error && <p role="alert" className={styles.error}>Не удалось изменить статус. Повторите попытку.</p>}
            <div className={styles.decision}>
              <button type="button" disabled={pending} onClick={() => dialog.current?.close()}>Отмена</button>
              <button type="submit" className={selected.blocked ? styles.add : styles.deleteButton}
                disabled={pending || (!selected.blocked && !reason.trim())}>
                {pending ? "Сохраняем…" : selected.blocked ? "Разблокировать" : "Заблокировать"}
              </button>
            </div>
          </form>
        )}
      </dialog>
    </>
  );
}
