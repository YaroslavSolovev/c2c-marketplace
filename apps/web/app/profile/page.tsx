import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { authHeaders, currentUser } from "../../lib/session";
import { getData, type Listing, type City, type Category } from "../../lib/api";
import DeleteListing from "../backoffice/DeleteListing";
import RecordForm from "../backoffice/RecordForm";
import ListingCard from "../ListingCard";
import { ApiError } from "../states";

type Props = { searchParams: Promise<{ edit?: string; saved?: string }> };

export const metadata = { title: "Личный кабинет" };

export default async function Profile({ searchParams }: Props) {
  const user = await currentUser();
  if (!user) redirect("/login");

  const { edit, saved } = await searchParams;
  const items = await getData<Listing[]>("me/listings", await authHeaders());
  if (!items) return <ApiError />;

  if (edit !== undefined) {
    const item = items.find(row => String(row.id) === edit);
    if (edit !== "new" && !item) notFound();
    const [categories, cities] = await Promise.all([
      getData<Category[]>("categories"), getData<City[]>("cities"),
    ]);
    if (!categories || !cities) return <ApiError />;
    return (
      <div className="personalForm">
        <Link href="/profile">Мои объявления</Link>
        <RecordForm personal section="listings" item={item} categories={categories} cities={cities} />
      </div>
    );
  }

  return (
    <>
      <div className="profileHeading">
        <div>
          <h1>{user.name}</h1>
          <p>{user.email}</p>
        </div>
        <Link className="primary" href="/profile?edit=new">+ Разместить объявление</Link>
      </div>
      <div className="catalogHeading">
        <h2>Мои объявления <small>{items.length}</small></h2>
        <Link href="/favorites">Избранное</Link>
      </div>
      {saved === "1" && <p className="saved" role="status">Объявление сохранено</p>}
      {!items.length && <p>Вы пока не разместили ни одного объявления.</p>}
      <div className="grid">
        {items.map(item => (
          <div key={item.id}>
            <ListingCard item={item} />
            <div className="personalActions">
              <Link className="editMine" href={`/profile?edit=${item.id}`}>Редактировать</Link>
              <DeleteListing personal id={item.id} title={item.title} />
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
