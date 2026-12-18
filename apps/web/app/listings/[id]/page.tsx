import Link from "next/link";
import { notFound } from "next/navigation";
import { getData, price, type Listing } from "../../../lib/api";
import { ApiError, BackLink } from "../../states";

export default async function Details({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[1-9]\d*$/.test(id) || Number(id) > 2147483647) notFound();

  const item = await getData<Listing>(`listings/${id}`);
  if (!item) return <ApiError />;

  return (
    <>
      <BackLink />
      <article>
        <Link className="tag" href={`/listings?category=${item.category.id}`}>{item.category.name}</Link>
        <h1>{item.title}</h1>
        {item.photoId && <img className="fullPhoto" src={`/photos/${item.photoId}`} alt={item.title} />}
        <strong>{price(item.priceRub)}</strong>
        <p><Link href={`/listings?city=${item.city.id}`}>{item.city.name}, {item.city.region}</Link></p>
        <h2>Описание</h2>
        <p>{item.description}</p>
      </article>
    </>
  );
}
