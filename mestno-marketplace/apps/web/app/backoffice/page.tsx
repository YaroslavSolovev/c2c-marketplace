export const dynamic = "force-dynamic";

async function isApiAvailable() {
  const baseUrl = process.env.API_BASE_URL ?? "http://127.0.0.1:4000";
  try {
    const response = await fetch(new URL("/api/health", baseUrl), {
      cache: "no-store",
      signal: AbortSignal.timeout(2500),
    });
    return response.ok && (await response.json()).status === "ok";
  } catch {
    return false;
  }
}

export default async function Backoffice() {
  const available = await isApiAvailable();
  return (
    <>
      <h1>Бэкофис</h1>
      <p>{available ? "Соединение с API установлено." : "API недоступен. Проверьте запуск сервера и обновите страницу."}</p>
    </>
  );
}
