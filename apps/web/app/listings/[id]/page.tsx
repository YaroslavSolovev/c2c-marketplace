import ReportListing from "../ReportListing";
import ContactSeller from "../../sellers/ContactSeller";
import { currentUser } from "../../../lib/session";
import FavoriteButton from "../../favorites/FavoriteButton";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getData, price, type Listing } from "../../../lib/api";
import { CatalogBack } from "../Feed";
import { ApiError } from "../../states";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[1-9]\d*$/.test(id) || Number(id) > 2147483647) return {};
  const data = await getData<Listing>("listings/" + id);
  return { title: data?.title };
}

export default async function Details({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[1-9]\d*$/.test(id) || Number(id) > 2147483647) redirect("/404");

  const item = await getData<Listing>(`listings/${id}`);
  if (!item) return <ApiError />;

  const user = await currentUser();
  return (
    <>
      <CatalogBack id={item.id} />
      <article className="listing">
        {item.photoId && <img className="fullPhoto" src={`/photos/${item.photoId}`} alt={item.title} />}
        <div className="details">
          <Link href={`/listings?categoryId=${item.category.id}`}>{item.category.name}</Link>
          <h1>{item.title}</h1>
          <div className="listingActions">
            <strong>{price(item.priceRub)}</strong>
            <FavoriteButton full id={item.id} ownerId={item.ownerId} />
          </div>
          {item.owner ? (
            <div className="sellerBox">
              <Link className="sellerIdentity" href={`/sellers/${item.ownerId}`}>
                <span className="sellerAvatar" aria-hidden>{item.owner.name[0]}</span>
                <div><b>{item.owner.name}</b><small>Профиль продавца</small></div>
              </Link>
              {item.ownerId !== user?.id && <ContactSeller listingId={item.id} />}
            </div>
          ) : <p>Продавец недоступен</p>}
          {item.isDemo && <p className="demoNotice">Учебное объявление. Товар не продаётся, ответ в чате не гарантирован.</p>}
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
          {user?.id !== item.ownerId && <ReportListing key={id} listingId={item.id} loggedIn={!!user} />}
        </div>
      </article>
    </>
  );
}
