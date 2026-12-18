import { requireAdmin, authHeaders } from "../../lib/session";
import Link from "next/link";
import { getData } from "../../lib/api";
import { ApiError } from "../states";

type Stats = {
  listings: number;
  categories: number;
  cities: number;
  pendingReports: number;
};

export const metadata = { title: "Бэкофис" };

export default async function Backoffice() {
  await requireAdmin();
  const stats = await getData<Stats>("stats", await authHeaders());

  return (
    <>
      <h1>Бэкофис</h1>
      <div className="personalActions">
        <Link href="/backoffice/users">Пользователи</Link>
        <Link href="/backoffice/reports">Жалобы{stats && " · " + stats.pendingReports}</Link>
      </div>
      {stats ? (
        <section aria-label="Статистика каталога">
          <div className="results"><h2>Записи на сайте</h2></div>
          <div className="directory">
            <Link href="/backoffice/listings">Объявления · {stats.listings}</Link>
            <Link href="/backoffice/categories">Категории · {stats.categories}</Link>
            <Link href="/backoffice/cities">Города · {stats.cities}</Link>
          </div>
        </section>
      ) : (
        <ApiError />
      )}
    </>
  );
}
