import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowUpRight, MapPin, Search } from "lucide-react";
import { getData, price, type Category, type City, type Listing } from "../../lib/api";
import { ApiError } from "../states";

type Params = Record<string, string | string[] | undefined>;

type ListingPage = { items: Listing[]; total: number; totalPages: number };
const pageSize = 3;

function value(param: Params[string]) {
  return typeof param === "string" ? param.trim() : "";
}

function positiveId(param: Params[string]) {
  const id = value(param);
  return /^[1-9]\d*$/.test(id) && Number(id) <= 2147483647 ? id : "";
}

export default async function Catalog({ searchParams }: { searchParams: Promise<Params> }) {
  const params = await searchParams;
  const query = value(params.search ?? params.q).replaceAll("\0", "").slice(0, 200);
  const category = positiveId(params.categoryId ?? params.category);
  const city = positiveId(params.cityId ?? params.city);
  const minPrice = value(params.minPrice);
  const maxPrice = value(params.maxPrice);
  const sort = params.sort === "price_asc" || params.sort === "price_desc" ? params.sort : "newest";
  const page = Number(positiveId(params.page)) || 1;

  const invalidPrice = [minPrice, maxPrice].some(n => n && (!/^\d+$/.test(n) || Number(n) > 2147483647));
  const invalidRange = minPrice && maxPrice && Number(minPrice) > Number(maxPrice);
  const priceError = invalidPrice ? "Введите целую цену от 0 до 2 147 483 647 ₽."
    : invalidRange ? "Цена «от» не должна превышать цену «до»." : "";

  // В API и ссылках пагинации используем один набор фильтров.
  const filters = new URLSearchParams({ sort });
  if (query) filters.set("search", query);
  if (category) filters.set("categoryId", category);
  if (city) filters.set("cityId", city);
  if (minPrice) filters.set("minPrice", minPrice);
  if (maxPrice) filters.set("maxPrice", maxPrice);
  const pageUrl = (number: number) => `/listings?${filters}&page=${number}`;

  if ((page - 1) * pageSize > 2147483647) redirect(pageUrl(1));

  const api = `listings?${filters}&page=${page}&limit=${pageSize}`;
  const [results, categories, cities] = await Promise.all([
    priceError ? null : getData<ListingPage>(api),
    getData<Category[]>("categories"),
    getData<City[]>("cities"),
  ]);

  if (!categories || !cities || (!results && !priceError)) return <ApiError />;
  if (results && page > Math.max(1, results.totalPages)) redirect(pageUrl(1));
  const filtered = query || category || city || minPrice || maxPrice;

  return (
    <>
      <h1>Доска объявлений</h1>
      <form className="filters" action="/listings" method="get" key={filters.toString()}>
        <label>
          <Search size={21} />
          <input type="search" maxLength={200} name="search" aria-label="Поиск по названию" placeholder="Что ищете?" defaultValue={query} />
        </label>
        <select name="categoryId" aria-label="Категория" defaultValue={category}>
          <option value="">Все категории</option>
          {categories.map(c => <option value={c.id} key={c.id}>{c.name}</option>)}
        </select>
        <select name="cityId" aria-label="Город" defaultValue={city}>
          <option value="">Все города</option>
          {cities.map(c => <option value={c.id} key={c.id}>{c.name}, {c.region}</option>)}
        </select>
        <input type="number" name="minPrice" min="0" max="2147483647" placeholder="Цена от, ₽" aria-label="Цена от" defaultValue={minPrice} />
        <input type="number" name="maxPrice" min="0" max="2147483647" placeholder="Цена до, ₽" aria-label="Цена до" defaultValue={maxPrice} />
        <select name="sort" aria-label="Сортировка" defaultValue={sort}>
          <option value="newest">Сначала новые</option>
          <option value="price_asc">Сначала дешевле</option>
          <option value="price_desc">Сначала дороже</option>
        </select>
        <button>Найти</button>
      </form>
      <div className="results">
        <h2>{filtered ? "Результаты поиска" : "Объявления"} {results && <small>{results.total}</small>}</h2>
        {(filtered || sort !== "newest") && <Link href="/listings">Сбросить фильтры</Link>}
      </div>
      {priceError && <p role="alert">{priceError}</p>}
      {results && (
        <>
          {!results.total && <p>{filtered ? "Ничего не найдено. Попробуйте изменить запрос." : "Объявлений пока нет"}</p>}
          <div className="grid">
            {results.items.map(item => (
              <Link className="ticket" href={`/listings/${item.id}`} key={item.id}>
                {item.photoId && <img className="cover" loading="lazy" src={`/photos/${item.photoId}`} alt="" />}
                <span className="tag">{item.category.name}</span>
                <h3>{item.title}</h3>
                <p>{item.description}</p>
                <strong>{price(item.priceRub)}</strong>
                <div className="location">
                  <MapPin size={16} />{item.city.name}<ArrowUpRight size={20} />
                </div>
              </Link>
            ))}
          </div>
          {results.totalPages > 1 && (
            <div className="pagination" role="navigation" aria-label="Страницы каталога">
              {page > 1 && <Link href={pageUrl(page - 1)}>← Назад</Link>}
              <span>Страница {page} из {results.totalPages}</span>
              {page < results.totalPages && <Link href={pageUrl(page + 1)}>Вперёд →</Link>}
            </div>
          )}
        </>
      )}
    </>
  );
}
