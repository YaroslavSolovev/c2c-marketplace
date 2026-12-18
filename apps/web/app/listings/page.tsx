import Feed, { type ListingPage } from "./Feed";
import Link from "next/link";
import { Search, SlidersHorizontal } from "lucide-react";
import { getData, type Category, type City } from "../../lib/api";
import CityPicker from "../CityPicker";
import Sort from "../Sort";
import { ApiError } from "../states";

type Params = Record<string, string | string[] | undefined>;

const pageSize = 12;

function value(param: Params[string]) {
  return typeof param === "string" ? param.trim() : "";
}

function positiveId(param: Params[string]) {
  const id = value(param);
  return /^[1-9]\d*$/.test(id) && Number(id) <= 2147483647 ? id : "";
}

export const metadata = { title: "Объявления" };

export default async function Catalog({ searchParams }: { searchParams: Promise<Params> }) {
  const params = await searchParams;
  const query = value(params.search ?? params.q).replaceAll("\0", "").slice(0, 200);
  const category = positiveId(params.categoryId ?? params.category);
  const city = positiveId(params.cityId ?? params.city);
  const minPrice = value(params.minPrice);
  const maxPrice = value(params.maxPrice);
  const sort = params.sort === "price_asc" || params.sort === "price_desc" ? params.sort : "newest";

  const invalidPrice = [minPrice, maxPrice].some(n => n && (!/^\d+$/.test(n) || Number(n) > 2147483647));
  const invalidRange = minPrice && maxPrice && Number(minPrice) > Number(maxPrice);
  const priceError = invalidPrice ? "Введите целую цену от 0 до 2 147 483 647 ₽."
    : invalidRange ? "Цена «от» не должна превышать цену «до»." : "";

  // Один набор фильтров для первого запроса и подгрузки ленты.
  const filters = new URLSearchParams({ sort });
  if (query) filters.set("search", query);
  if (category) filters.set("categoryId", category);
  if (city) filters.set("cityId", city);
  if (minPrice) filters.set("minPrice", minPrice);
  if (maxPrice) filters.set("maxPrice", maxPrice);
  filters.set("limit", String(pageSize));

  const api = `listings?${filters}&page=1`;
  const [results, categories, cities] = await Promise.all([
    priceError ? null : getData<ListingPage>(api),
    getData<Category[]>("categories"),
    getData<City[]>("cities"),
  ]);

  if (!categories || !cities || (!results && !priceError)) return <ApiError />;
  const filtered = query || category || city || minPrice || maxPrice;

  const summary = [
    categories.find(c => String(c.id) === category)?.name,
    minPrice && "от " + minPrice + " ₽",
    maxPrice && "до " + maxPrice + " ₽",
  ].filter(Boolean).join(" · ");

  return (
    <form className="catalog" method="get" action="/listings" key={filters.toString()}>
      <div className="searchBar">
        <label><Search size={22} />
          <input type="search" maxLength={200} name="search" aria-label="Поиск по названию" placeholder="Что вы ищете?" defaultValue={query} />
        </label>
        <CityPicker cities={cities} initial={Number(city)} />
        <button className="primary">Найти</button>
      </div>
      <div className="catalogHeading">
        <h1>{filtered ? "Результаты поиска" : "Все объявления"} {results && <small>{results.total}</small>}</h1>
        <label className="toggle">
          <SlidersHorizontal size={17} /> Фильтры
          <input type="checkbox" aria-controls="filters" defaultChecked={Boolean(priceError)} />
        </label>
        <Sort value={sort} />
      </div>
      {summary && !priceError && (
        <div className="applied">{summary}<Link href="/listings">Сбросить всё</Link></div>
      )}
      <div className="catalogBody">
        <aside id="filters">
          <div className="filterTitle"><SlidersHorizontal size={18} />Фильтры</div>
          <fieldset>
            <legend>Категория</legend>
            <label><input type="radio" name="categoryId" value="" defaultChecked={!category} />Все категории</label>
            {categories.map(c => (
              <label key={c.id}><input type="radio" name="categoryId" value={c.id} defaultChecked={String(c.id) === category} />{c.name}</label>
            ))}
          </fieldset>
          <fieldset>
            <legend>Цена, ₽</legend>
            <div className="range">
              <input type="number" name="minPrice" min="0" max="2147483647" placeholder="От" aria-label="Цена от" defaultValue={minPrice} />
              <input type="number" name="maxPrice" min="0" max="2147483647" placeholder="До" aria-label="Цена до" defaultValue={maxPrice} />
            </div>
            {priceError && <p role="alert">{priceError}</p>}
          </fieldset>
          <button className="apply">Применить</button>
          {(filtered || sort !== "newest") && <Link className="reset" href="/listings">Сбросить фильтры</Link>}
        </aside>
        <section>
          {results && !results.total && (
            <div className="empty">
              <Search size={32} />
              <h2>{filtered ? "Ничего не найдено" : "Объявлений пока нет"}</h2>
              {filtered && <Link href="/listings">Показать все объявления</Link>}
            </div>
          )}
          {results && results.total > 0 && <Feed initial={results} filters={filters.toString()} />}
        </section>
      </div>
    </form>
  );
}
