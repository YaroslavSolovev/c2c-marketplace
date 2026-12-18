"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { deleteListing } from "./save";
import styles from "./editor.module.css";

export default function DeleteListing({ id, title, personal = false }: { id: number; title: string; personal?: boolean }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function remove() {
    if (!window.confirm(`Удалить объявление №${id} «${title}»?\n\nОно исчезнет из каталога, профиля и избранного. Переписка сохранится.`)) return;
    setPending(true);
    setError("");
    try {
      const message = await deleteListing(id, personal);
      if (message) setError(message);
    } catch {
      setError("Не удалось проверить результат. Обновите страницу.");
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <button type="button" className={styles.deleteButton} onClick={remove} disabled={pending}>
        <Trash2 size={16} />{pending ? "Удаляем…" : "Удалить"}
      </button>
      {error && <p role="alert" className={styles.error}>{error}</p>}
    </>
  );
}
