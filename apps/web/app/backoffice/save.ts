"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { authHeaders } from "../../lib/session";

export async function saveRecord(section: string, id: number | undefined, form: FormData) {
  if (!["me/listings", "listings", "categories", "cities"].includes(section)) {
    throw new Error("Неизвестный раздел");
  }
  if (id !== undefined && (!Number.isSafeInteger(id) || id < 1)) {
    throw new Error("Некорректный номер записи");
  }

  const data = Object.fromEntries(form);
  const file = data.photo;
  let photo: string | null | undefined;
  if (file instanceof File && file.size > 0) {
    if (file.size > 5 * 1024 * 1024) return "Фото должно быть до 5 МБ.";
    photo = Buffer.from(await file.arrayBuffer()).toString("base64");
  } else if (data.removePhoto) {
    photo = null;
  }

  const body = section === "listings" || section === "me/listings" ? {
    photo,
    title: data.title,
    condition: String(data.condition ?? "").trim() || null,
    meeting: String(data.meeting ?? "").trim() || null,
    description: data.description,
    priceRub: data.priceRub === "" ? null : Number(data.priceRub),
    categoryId: Number(data.categoryId),
    cityId: Number(data.cityId),
  } : data;

  const base = process.env.API_BASE_URL ?? "http://127.0.0.1:4000";
  const url = `${base}/api/${section}` + (id ? "/" + id : "");
  const response = await fetch(url, {
    method: id ? "PATCH" : "POST",
    headers: { ...await authHeaders(), "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(8000),
  });

  if (response.ok) return null;
  if (response.status === 401) return "Войдите в аккаунт повторно.";
  if (response.status === 403) return "Войдите как администратор.";
  if (response.status === 404) return "Запись не найдена. Вернитесь к списку.";
  if (response.status === 400) {
    const { errors } = await response.json();
    const field = errors?.[0]?.field;
    if (field === "photo") return "Выберите фото JPEG, PNG или WebP до 5 МБ и 40 Мп.";
    if (field === "cityId" || field === "categoryId") return "Проверьте выбранные город и категорию.";
    return "Проверьте поля формы. Текст не может состоять только из пробелов.";
  }
  return "Ошибка сервера. Попробуйте сохранить ещё раз.";
}

export async function deleteListing(id: number, personal: boolean) {
  if (!Number.isSafeInteger(id) || id < 1) return "Некорректный номер объявления.";
  const base = process.env.API_BASE_URL ?? "http://127.0.0.1:4000";
  const section = personal ? "me/listings" : "listings";
  const response = await fetch(`${base}/api/${section}/${id}`, {
    method: "DELETE",
    headers: await authHeaders(),
    signal: AbortSignal.timeout(8000),
  });

  if (response.status === 401) return "Войдите в аккаунт повторно.";
  if (response.status === 403) return "Войдите как администратор.";
  if (!response.ok && response.status !== 404) return "Не удалось удалить объявление.";
  revalidatePath("/", "layout");
  if (personal) redirect("/profile");
  return null;
}
