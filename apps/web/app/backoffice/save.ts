"use server";

export async function saveRecord(section: string, id: number | undefined, form: FormData) {
  if (!["listings", "categories", "cities"].includes(section)) {
    throw new Error("Неизвестный раздел");
  }
  if (id !== undefined && (!Number.isSafeInteger(id) || id < 1)) {
    throw new Error("Некорректный номер записи");
  }

  const data = Object.fromEntries(form);
  const body = section === "listings" ? {
    title: data.title,
    description: data.description,
    priceRub: data.priceRub === "" ? null : Number(data.priceRub),
    categoryId: Number(data.categoryId),
    cityId: Number(data.cityId),
  } : data;

  const base = process.env.API_BASE_URL ?? "http://127.0.0.1:4000";
  const url = `${base}/api/${section}` + (id ? "/" + id : "");
  const response = await fetch(url, {
    method: id ? "PATCH" : "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(8000),
  });

  if (response.ok) return null;
  if (response.status === 404) return "Запись не найдена. Вернитесь к списку.";
  if (response.status === 400) {
    const { errors } = await response.json();
    const field = errors?.[0]?.field;
    if (field === "cityId" || field === "categoryId") return "Проверьте выбранные город и категорию.";
    return "Проверьте поля формы. Текст не может состоять только из пробелов.";
  }
  return "Ошибка сервера. Попробуйте сохранить ещё раз.";
}
