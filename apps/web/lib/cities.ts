import type { City } from "./api";

function normalize(value: string) {
  return value.trim().toLowerCase().replaceAll("ё", "е").replace(/[- .,]+/g, " ");
}

export function filterCities(cities: City[], query: string) {
  const term = normalize(query);
  function rank(city: City) {
    const name = normalize(city.name);
    if (name === term) return 0;
    if (name.startsWith(term)) return 1;
    return 2;
  }
  return cities.filter(city => normalize(city.name + " " + city.region).includes(term))
    .sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name, "ru"));
}
