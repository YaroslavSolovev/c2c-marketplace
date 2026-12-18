import CityDirectory from "../CityDirectory";
import { getData, type City } from "../../lib/api";
import { ApiError } from "../states";

export const metadata = { title: "Города" };

export default async function Cities() {
  const cities = await getData<City[]>("cities/counts");
  if (!cities) return <ApiError />;

  return (
    <>
      <h1>Города</h1>
      {!cities.length && <p>Городов пока нет.</p>}
      {cities.length > 0 && <CityDirectory cities={cities} />}
    </>
  );
}
