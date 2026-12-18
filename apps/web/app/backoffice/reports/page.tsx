import Link from "next/link";
import { authHeaders, requireAdmin } from "../../../lib/session";
import { getData } from "../../../lib/api";
import { ApiError } from "../../states";
import styles from "../editor.module.css";
import Review from "./Review";

type Report = {
  id: number;
  reason: string;
  status: "PENDING" | "UPHELD" | "DISMISSED";
  createdAt: string;
  reviewedAt: string | null;
  reporter: { name: string };
  reviewer: { name: string } | null;
  listing: { id: number; title: string; deletedAt: string | null; owner: { name: string; blocked: boolean } | null };
};

export const metadata = { title: "Жалобы" };

function date(value: string) {
  return new Date(value).toLocaleString("ru-RU", {
    dateStyle: "short", timeStyle: "short", timeZone: "Europe/Moscow",
  });
}

export default async function Reports({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  await requireAdmin();
  const history = (await searchParams).view === "history";
  const reports = await getData<Report[]>(history ? "reports?view=history" : "reports", await authHeaders());
  if (!reports) return <ApiError />;

  return (
    <div className={styles.panel}>
      <Link href="/backoffice">Бэкофис</Link>
      <div className={styles.heading}>
        <h1>Жалобы</h1>
        <div className={styles.tabs}>
          <Link href="/backoffice/reports" aria-current={!history ? "page" : undefined}>Новые</Link>
          <Link href="/backoffice/reports?view=history" aria-current={history ? "page" : undefined}>Рассмотренные</Link>
        </div>
      </div>
      {!reports.length && <p>{history ? "Рассмотренных жалоб пока нет." : "Новых жалоб нет."}</p>}
      {reports.map(report => {
        const { listing } = report;
        const title = "№" + listing.id + " · " + listing.title;
        return (
          <article key={report.id} className={styles.report}>
            <small>Жалоба №{report.id} · {date(report.createdAt)} · {report.reporter.name}</small>
            <h2>{listing.deletedAt || listing.owner?.blocked ? title :
              <Link href={"/listings/" + listing.id}>{title}</Link>}</h2>
            <small>Продавец — {listing.owner?.name ?? "не указан"}
              {listing.deletedAt ? " · Объявление снято" : listing.owner?.blocked && " · Продавец заблокирован"}
            </small>
            <p>{report.reason}</p>
            {report.reviewedAt ? (
              <div>
                <b>{report.status === "UPHELD" ? "Нарушение подтверждено" : "Жалоба отклонена"}</b>
                {" · "}{report.reviewer?.name} · {date(report.reviewedAt)}
              </div>
            ) : <Review id={report.id} title={title} removed={!!listing.deletedAt} />}
          </article>
        );
      })}
    </div>
  );
}
