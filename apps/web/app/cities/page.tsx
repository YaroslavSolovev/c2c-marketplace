import Link from "next/link";
import { getData, type City } from "../../lib/api";
import { ApiError } from "../states";

export default async function Cities() {
  const cities = await getData<City[]>("cities");
  if (!cities) return <ApiError />;

  return (
    <>
      <h1>Города</h1>
      {!cities.length && <p>Городов пока нет.</p>}
      <div className="directory">
        {cities.map(c => <Link key={c.id} href={`/listings?city=${c.id}`}>{c.name}, {c.region}</Link>)}
      </div>
    </>
  );
}
