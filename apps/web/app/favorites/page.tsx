import { redirect } from "next/navigation";
import { authHeaders, currentUser } from "../../lib/session";
import { getData, type Listing } from "../../lib/api";
import ListingCard from "../ListingCard";
import { ApiError } from "../states";
import Link from "next/link";

export const metadata = { title: "Избранное" };

export default async function Favorites() {
  if (!await currentUser()) redirect("/login");
  const items = await getData<Listing[]>("me/favorites", await authHeaders());
  if (!items) return <ApiError />;
  return (
    <>
      <Link href="/profile">Личный кабинет</Link>
      <div className="catalogHeading"><h1>Избранное <small>{items.length}</small></h1></div>
      {!items.length && <p>Здесь появятся объявления, которые вы отметите сердечком. <Link href="/listings">В каталог</Link></p>}
      <div className="grid">
        {items.map(item => <ListingCard key={item.id} item={item} />)}
      </div>
    </>
  );
}
