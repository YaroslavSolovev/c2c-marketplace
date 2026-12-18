import { requireAdmin } from "../../../lib/session";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Pencil, Plus } from "lucide-react";
import { getData, price, type Category, type City, type Listing } from "../../../lib/api";
import { ApiError } from "../../states";
import CityDirectory from "../../CityDirectory";
import DeleteListing from "../DeleteListing";
import RecordForm from "../RecordForm";
import styles from "../editor.module.css";

type Props = {
  params: Promise<{ section: string }>;
  searchParams: Promise<{ edit?: string; saved?: string }>;
};

const titles = { listings: "Объявления", categories: "Категории", cities: "Города" };

export const metadata = { title: "Редактор" };

export default async function Records({ params, searchParams }: Props) {
  await requireAdmin();
  const { section } = await params;
  if (section !== "listings" && section !== "categories" && section !== "cities") notFound();

  const { edit, saved } = await searchParams;
  const path = `/backoffice/${section}`;
  const showForm = edit !== undefined;
  const needsOptions = showForm && section === "listings";
  const [records, categories, cities] = await Promise.all([
    getData<(Listing | Category | City)[]>(section),
    needsOptions ? getData<Category[]>("categories") : [],
    needsOptions ? getData<City[]>("cities") : [],
  ]);
  if (!records || !categories || !cities) return <ApiError />;

  const current = records.find(item => String(item.id) === edit);
  if (showForm && edit !== "new" && !current) notFound();

  return (
    <div className={styles.panel}>
      <Link href="/backoffice">Бэкофис</Link>
      <div className={styles.heading}>
        <h1>{titles[section]}</h1>
        {!showForm && <Link className={styles.add} href={path + "?edit=new"}><Plus size={18} />Добавить</Link>}
      </div>
      {showForm ? (
        <RecordForm key={edit} section={section} item={current} categories={categories} cities={cities} />
      ) : (
        <>
          {saved === "1" && <p role="status" className={styles.success}>Запись сохранена</p>}
          {!records.length && <p>Записей пока нет.</p>}
          {section === "cities" ? <CityDirectory cities={records as City[]} edit /> : (
          <ul className={styles.list}>
            {records.map(item => (
              <li key={item.id}>
                <div>
                  <b>{"title" in item ? item.title : item.name}</b>
                  {"region" in item && <p>{item.region}</p>}
                  {"title" in item && <p>{price(item.priceRub)} · {item.category.name} · {item.city.name}</p>}
                </div>
                <Link href={path + "?edit=" + item.id}><Pencil size={16} />Редактировать</Link>
                {"title" in item && <DeleteListing id={item.id} title={item.title} />}
              </li>
            ))}
          </ul>)}
        </>
      )}
    </div>
  );
}
