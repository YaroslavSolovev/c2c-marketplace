import Link from "next/link";

export function ApiError() {
  return (
    <section className="empty" role="alert">
      <h2>Не удалось загрузить данные</h2>
      <p>Сервер временно недоступен.</p>
      <a href="">Повторить</a>
    </section>
  );
}

export function BackLink() {
  return <Link className="back" href="/listings">← Все объявления</Link>;
}
