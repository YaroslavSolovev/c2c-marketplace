import Link from "next/link";
import { getData, type Category } from "../../lib/api";
import { ApiError } from "../states";

export const metadata = { title: "Категории" };

export default async function Categories() {
  const categories = await getData<Category[]>("categories");
  if (!categories) return <ApiError />;

  return (
    <>
      <h1>Категории</h1>
      {!categories.length && <p>Категорий пока нет.</p>}
      <div className="directory">
        {categories.map(c => <Link key={c.id} href={`/listings?category=${c.id}`}>{c.name}</Link>)}
      </div>
    </>
  );
}
