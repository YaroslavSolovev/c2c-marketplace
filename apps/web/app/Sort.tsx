"use client";

import { ArrowDownUp } from "lucide-react";

export default function Sort({ value }: { value: string }) {
  return (
    <label className="sort">
      <ArrowDownUp size={17} />
      <select name="sort" aria-label="Сортировка" defaultValue={value}
        onChange={event => event.target.form?.requestSubmit()}>
        <option value="newest">Сначала новые</option>
        <option value="price_asc">Сначала дешевле</option>
        <option value="price_desc">Сначала дороже</option>
      </select>
    </label>
  );
}
