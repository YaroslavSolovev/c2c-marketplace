"use client";

import { useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import type { City } from "../lib/api";
import { filterCities } from "../lib/cities";

export default function CityDirectory({ cities, edit = false }: { cities: City[]; edit?: boolean }) {
  const [query, setQuery] = useState("");
  const matches = filterCities(cities, query);
  return (
    <>
      <div className="citySearch">
        <Search size={20} />
        <input type="search" aria-label="Город или регион" placeholder="Город или регион"
          value={query} onChange={e => setQuery(e.target.value)} />
      </div>
      {!matches.length && <p>Город не найден.</p>}
      <div className="directory cities">
        {matches.map(city => (
          <Link prefetch={false} key={city.id} href={edit ? `/backoffice/cities?edit=${city.id}` : `/listings?cityId=${city.id}`}>
            <span>{city.name}<small>{city.region}</small></span>
            {edit && <span>Изменить</span>}
          </Link>
        ))}
      </div>
    </>
  );
}
