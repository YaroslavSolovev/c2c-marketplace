import { currentUser } from "../../../lib/session";
import FavoriteButton from "../../favorites/FavoriteButton";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getData, price, type Listing } from "../../../lib/api";
import { ApiError, BackLink } from "../../states";

export default async function Details({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[1-9]\d*$/.test(id) || Number(id) > 2147483647) notFound();

  const item = await getData<Listing>(`listings/${id}`);
  if (!item) return <ApiError />;

  const user = await currentUser();
  return (
    <>
      <BackLink />
      <article className="listing">
        {item.photoId && <img className="fullPhoto" src={`/photos/${item.photoId}`} alt={item.title} />}
        <div className="details">
          <Link href={`/listings?categoryId=${item.category.id}`}>{item.category.name}</Link>
          <h1>{item.title}</h1>
          <div className="listingActions">
            <strong>{price(item.priceRub)}</strong>
            <FavoriteButton full id={item.id} ownerId={item.ownerId} />
          </div>
          {item.ownerId && item.ownerId !== user?.id && (
            <Link className="primary contactSeller" href={"/chats?listing=" + item.id}>Написать продавцу</Link>
          )}
          <dl>
            {item.condition && <><dt>Состояние</dt><dd>{item.condition}</dd></>}
            <dt>Город</dt>
            <dd><Link href={`/listings?cityId=${item.city.id}`}>{item.city.name === item.city.region ? item.city.name : item.city.name + ", " + item.city.region}</Link></dd>
            {item.meeting && <><dt>Как забрать</dt><dd>{item.meeting}</dd></>}
          </dl>
          <h2>Описание</h2>
          <p>{item.description}</p>
          <small>№ {item.id} · <time dateTime={item.createdAt}>{new Date(item.createdAt).toLocaleDateString("ru-RU", {
            day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Moscow",
          })}</time></small>
        </div>
      </article>
    </>
  );
}
