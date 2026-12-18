"use client";

import Link from "next/link";
import { Flag } from "lucide-react";
import { useRef, useState } from "react";
import { reportListing } from "../reports";
import styles from "../backoffice/editor.module.css";

export default function ReportListing({ listingId, loggedIn }: { listingId: number; loggedIn: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [reason, setReason] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const login = "/login?report=" + listingId;
  const label = <><Flag size={16} />Пожаловаться на объявление</>;

  async function submit() {
    if (pending || !reason.trim()) return;
    setPending(true);
    setError("");
    const code = await reportListing(listingId, reason.trim()).catch(() => 0);
    setPending(false);
    if (code === 401) return window.location.assign(login);
    if (code === 201 || code === 409) {
      dialog.current?.close();
      setNotice(code === 201 ? "Жалоба отправлена на рассмотрение." : "Ваша жалоба уже на рассмотрении.");
    } else {
      setError(code === 404 ? "Объявление больше недоступно." : "Не удалось отправить жалобу. Попробуйте ещё раз.");
    }
  }

  if (!loggedIn) return <Link className={styles.flag} href={login}>{label}</Link>;
  if (notice) return <p role="status" className={styles.success}>{notice}</p>;
  return (
    <>
      <button id="report" className={styles.flag} onClick={() => {
        setError("");
        dialog.current?.showModal();
      }}>{label}</button>
      <dialog ref={dialog} aria-labelledby="report-title" onCancel={event => {
        if (pending) event.preventDefault();
      }}>
        <form className={styles.form} onSubmit={event => { event.preventDefault(); submit(); }}>
          <h2 id="report-title">Жалоба на объявление №{listingId}</h2>
          <label>Причина жалобы
            <textarea required rows={5} maxLength={1000} value={reason} disabled={pending}
              placeholder="Опишите, что нарушено. Например, продавец требует предоплату."
              onChange={event => setReason(event.target.value)} />
          </label>
          <small>Жалобу увидит только администратор. {reason.length}/1000</small>
          {error && <span role="alert" className={styles.error}>{error}</span>}
          <div className={styles.decision}>
            <button type="button" disabled={pending} onClick={() => dialog.current?.close()}>Отмена</button>
            <button className={styles.add} disabled={pending || !reason.trim()}>
              {pending ? "Отправляем…" : "Отправить жалобу"}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
