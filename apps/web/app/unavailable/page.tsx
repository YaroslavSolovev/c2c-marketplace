import Link from "next/link";

export const metadata = { title: "Сервер недоступен" };

export default function Unavailable() {
  return (
    <section className="empty" role="alert">
      <h1>Не удалось проверить вход</h1>
      <p>Сервер временно недоступен. Попробуйте открыть страницу позже.</p>
      <Link href="/profile">Проверить ещё раз</Link>
    </section>
  );
}
