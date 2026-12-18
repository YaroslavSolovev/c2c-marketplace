"use client";

import CityPicker from "../CityPicker";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import type { Category, City, Listing } from "../../lib/api";
import { saveRecord } from "./save";
import styles from "./editor.module.css";

type Props = {
  personal?: boolean;
  section: "listings" | "categories" | "cities";
  item?: Listing | Category | City;
  categories: Category[];
  cities: City[];
};

export default function RecordForm({ personal = false, section, item, categories, cities }: Props) {
  const [newPhoto, setNewPhoto] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const path = personal ? "/profile" : "/backoffice/" + section;
  const listing = item && "title" in item ? item : undefined;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const form = new FormData(event.currentTarget);
    if (section === "listings" && !form.get("cityId")) {
      setError("Выберите город.");
      return;
    }
    const file = form.get("photo");
    if (file instanceof File && file.size > 5 * 1024 * 1024) {
      setError("Фото должно быть до 5 МБ.");
      return;
    }
    setError("");
    setSaving(true);
    try {
      const message = await saveRecord(personal ? "me/listings" : section, item?.id, form);
      if (!message) {
        window.location.replace(path + "?saved=1");
        return;
      }
      setError(message);
    } catch {
      setError("Нет ответа от сервера. Проверьте список перед повторной отправкой.");
    }
    setSaving(false);
  }

  if (section === "listings" && (!categories.length || !cities.length)) {
    return (
      <div className={styles.form}>
        <p>Для объявления нужны категория и город.</p>
        {!personal && !categories.length && <Link href="/backoffice/categories?edit=new">Добавить категорию</Link>}
        {!personal && !cities.length && <Link href="/backoffice/cities?edit=new">Добавить город</Link>}
        <Link href={path}>К списку объявлений</Link>
      </div>
    );
  }

  return (
    <form method="post" className={styles.form} onSubmit={submit}>
      <h2>{item ? "Редактирование" : personal ? "Новое объявление" : "Новая запись"}</h2>
      {section === "listings" ? (
        <>
          <label>Заголовок
            <input name="title" defaultValue={listing?.title} maxLength={200} required />
          </label>
          <label>Состояние
            <input name="condition" defaultValue={listing?.condition ?? ""} placeholder="Например, есть следы использования" maxLength={200} />
          </label>
          <label>Где и как забрать
            <input name="meeting" defaultValue={listing?.meeting ?? ""} placeholder="Район, метро или условия доставки" maxLength={200} />
          </label>
          <label>Описание
            <textarea name="description" defaultValue={listing?.description} maxLength={10000} rows={5} required />
          </label>
          {listing?.photoId && !newPhoto && (
            <>
              <img className={styles.preview} src={`/photos/${listing.photoId}`} alt="Текущее фото" />
              <label className={styles.remove}>
                <input type="checkbox" name="removePhoto" />
                Удалить фото при сохранении
              </label>
            </>
          )}
          <label>{listing?.photoId ? "Заменить фото" : "Фото"} (JPEG, PNG, WebP до 5 МБ)
            <input type="file" name="photo" accept="image/jpeg,image/png,image/webp"
              onChange={event => setNewPhoto(Boolean(event.target.files?.length))} />
          </label>
          <label>Цена, ₽
            <input name="priceRub" type="number" min={0} max={2147483647} step={1} defaultValue={listing?.priceRub} required />
          </label>
          <label>Категория
            <select name="categoryId" defaultValue={listing?.category.id ?? ""} required>
              <option value="">Выберите категорию</option>
              {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
          <div>Город</div>
          <CityPicker cities={cities} initial={listing?.city.id} required />
        </>
      ) : (
        <>
          <label>Название
            <input name="name" defaultValue={item && "name" in item ? item.name : ""} maxLength={200} required />
          </label>
          {section === "cities" && (
            <label>Регион
              <input name="region" defaultValue={item && "region" in item ? item.region : ""} maxLength={200} required />
            </label>
          )}
        </>
      )}
      {error && <p role="alert" className={styles.error}>{error}</p>}
      <div className={styles.actions}>
        <button type="submit" disabled={saving}>{saving ? "Сохранение…" : personal && !item ? "Опубликовать" : "Сохранить"}</button>
        <Link href={path}>Отмена</Link>
      </div>
    </form>
  );
}
