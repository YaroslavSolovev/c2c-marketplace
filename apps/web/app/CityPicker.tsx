"use client";

import { useRef, useState } from "react";
import { Check, ChevronDown, MapPin, Search, X } from "lucide-react";
import type { City } from "../lib/api";
import { filterCities } from "../lib/cities";

type Props = { cities: City[]; initial?: number; required?: boolean };

export default function CityPicker({ cities, initial, required = false }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const [selected, setSelected] = useState(cities.find(c => c.id === initial));
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const matches = open ? filterCities(cities, query) : [];

  function choose(city?: City) {
    setSelected(city);
    dialog.current?.close();
    if (field.current) {
      field.current.value = city ? String(city.id) : "";
      if (!required) field.current.form?.requestSubmit();
    }
  }

  return (
    <div className="cityPicker">
      <input ref={field} type="hidden" name="cityId" value={selected?.id ?? ""} />
      <button className="cityTrigger" type="button" aria-haspopup="dialog" onClick={() => {
        setOpen(true);
        setQuery("");
        dialog.current?.showModal();
        input.current?.focus();
      }}>
        <MapPin size={19} />
        <span>{selected ? selected.name : required ? "Выберите город" : "Все города"}</span>
        <ChevronDown size={16} />
      </button>
      {selected && selected.region !== selected.name && <span className="region">{selected.region}</span>}
      <dialog onClose={() => setOpen(false)} ref={dialog} aria-label="Выбор города" onClick={e => {
        if (e.target === e.currentTarget) e.currentTarget.close();
      }}>
        <div className="pickerBody">
          <div className="pickerTitle">
            <h2>Выберите город</h2>
            <button type="button" aria-label="Закрыть" onClick={() => dialog.current?.close()}><X /></button>
          </div>
          <div className="citySearch">
            <Search size={19} />
            <input ref={input} type="search" placeholder="Город или регион" aria-label="Город или регион"
              value={query} onChange={e => setQuery(e.target.value)}
              onKeyDown={e => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  if (query.trim() && matches.length) {
                    if (matches[0].name === matches[1]?.name) {
                      dialog.current?.querySelector<HTMLButtonElement>(".options button[data-city]")?.focus();
                    } else {
                      choose(matches[0]);
                    }
                  }
                }
              }} />
          </div>
          <div className="options" key={query}>
            {!required && <button type="button" onClick={() => choose()}>Все города {!selected && <Check size={18} />}</button>}
            {open && !matches.length && <p>Город не найден. Проверьте название.</p>}
            {matches.map(city => (
              <button type="button" data-city key={city.id} onClick={() => choose(city)}>
                <span>{city.name}{city.region !== city.name && <small>{city.region}</small>}</span>
                {city.id === selected?.id && <Check size={18} />}
              </button>
            ))}
          </div>
        </div>
      </dialog>
    </div>
  );
}
