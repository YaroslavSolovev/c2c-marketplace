"use client";

import { useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import type { City } from "../lib/api";
import { filterCities } from "../lib/cities";

export default function CityDirectory({ cities, edit = false }: { cities: City[]; edit?: boolean }) {
  const [query, setQuery] = useState("");
  const [all, setAll] = useState(false);
  const matches = filterCities(cities, query);
  const active = matches.filter(city => city.count).sort((a, b) => Number(b.count) - Number(a.count));
  const short = !edit && !all && !query.trim() && active.length > 0;
  const visible = short ? active : matches;
  return (
    <>
      <div className="citySearch">
        <Search size={20} />
        <input type="search" aria-label="Город или регион" placeholder="Город или регион"
          value={query} onChange={e => setQuery(e.target.value)} />
      </div>
      {short && <p>Города с объявлениями · рядом указано количество товаров</p>}
      {!matches.length && <p>Город не найден.</p>}
      <div className="directory cities">
        {visible.map(city => (
          <Link prefetch={false} key={city.id} href={edit ? `/backoffice/cities?edit=${city.id}` : `/listings?cityId=${city.id}`}>
            <span>{city.name}<small>{city.region}</small></span>
            {edit ? <span>Изменить</span> : <span aria-label="Объявлений">{city.count}</span>}
          </Link>
        ))}
      </div>
      {short && <button className="apply" type="button" onClick={() => setAll(true)}>Все города ({cities.length})</button>}
    </>
  );
}
