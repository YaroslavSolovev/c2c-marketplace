import Link from "next/link";
import { ArrowUpRight, MapPin, Search } from "lucide-react";
import { getData, price, type Category, type City, type Listing } from "../../lib/api";
import { ApiError } from "../states";

type Params = Record<string, string | string[] | undefined>;

export default async function Catalog({ searchParams }: { searchParams: Promise<Params> }) {
  const params = await searchParams;
  const query = typeof params.q === "string" ? params.q.trim() : "";
  const category = typeof params.category === "string" ? params.category : "";
  const city = typeof params.city === "string" ? params.city : "";
  const [listings, categories, cities] = await Promise.all([
    getData<Listing[]>("listings"),
    getData<Category[]>("categories"),
    getData<City[]>("cities"),
  ]);

  if (!listings || !categories || !cities) return <ApiError />;

  const results = listings.filter(item =>
    (!category || String(item.category.id) === category) &&
    (!city || String(item.city.id) === city) &&
    item.title.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <>
      <h1>Доска объявлений</h1>
      <form action="/listings" key={JSON.stringify([query, category, city])}>
        <label>
          <Search size={21} />
          <input type="search" name="q" aria-label="Поиск по названию" placeholder="Что ищете?" defaultValue={query} />
        </label>
        <select name="category" aria-label="Категория" defaultValue={category}>
          <option value="">Все категории</option>
          {categories.map(c => <option value={c.id} key={c.id}>{c.name}</option>)}
        </select>
        <select name="city" aria-label="Город" defaultValue={city}>
          <option value="">Все города</option>
          {cities.map(c => <option value={c.id} key={c.id}>{c.name}, {c.region}</option>)}
        </select>
        <button>Найти</button>
      </form>
      {listings.length === 0 ? (
        <section className="empty"><h2>Объявлений пока нет</h2></section>
      ) : (
        <>
          <div className="results">
            <h2>{query || city || category ? "Результаты поиска" : "Свежие объявления"} <small>{results.length}</small></h2>
            {(query || city || category) && <Link href="/listings">Сбросить фильтры</Link>}
          </div>
          {results.length === 0 && <p>Ничего не найдено. Попробуйте изменить запрос.</p>}
          <div className="grid">
            {results.map(item => (
              <Link className="ticket" href={`/listings/${item.id}`} key={item.id}>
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
        </>
      )}
    </>
  );
}
