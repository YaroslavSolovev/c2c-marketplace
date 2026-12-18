"use client";

import { useState } from "react";
import { reviewReport } from "../../reports";
import styles from "../editor.module.css";

export default function Review({ id, title, removed }: { id: number; title: string; removed: boolean }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function decide(status: "DISMISSED" | "UPHELD") {
    const question = status === "DISMISSED" ? "Отклонить жалобу?" : removed
      ? "Подтвердить нарушение? Объявление уже снято."
      : "Подтвердить нарушение и снять объявление? Переписка сохранится.";
    if (!window.confirm(question + "\n\n" + title)) return;
    setPending(true);
    setError("");
    const code = await reviewReport(id, status).catch(() => 0);
    if (code !== 204) {
      setError(code === 404 ? "Жалоба уже рассмотрена или недоступна. Обновите страницу."
        : "Не удалось сохранить решение. Обновите страницу.");
      setPending(false);
    }
  }

  return (
    <>
      <div className={styles.decision}>
        <button disabled={pending} onClick={() => decide("DISMISSED")}>Отклонить</button>
        <button disabled={pending} className={styles.deleteButton} onClick={() => decide("UPHELD")}>
          {removed ? "Подтвердить нарушение" : "Подтвердить и снять объявление"}
        </button>
      </div>
      {error && <span role="alert" className={styles.error}>{error}</span>}
    </>
  );
}
