import { redirect } from "next/navigation";

export type Category = { id: number; name: string };
export type City = { id: number; name: string; region: string; count?: number };
export type Listing = {
  id: number;
  isDemo: boolean;
  ownerId: number | null;
  owner: { name: string } | null;
  title: string;
  condition: string | null;
  meeting: string | null;
  createdAt: string;
  description: string;
  priceRub: number;
  photoId: string | null;
  category: Category;
  city: City;
};

export async function getData<T>(path: string, headers?: HeadersInit): Promise<T | null> {
  const base = process.env.API_BASE_URL ?? "http://127.0.0.1:4000";
  const response = await fetch(`${base}/api/${path}`, {
    headers,
    cache: "no-store",
    signal: AbortSignal.timeout(5000),
  }).catch(() => null);

  if (response?.status === 404 && (path.startsWith("listings/") || path.startsWith("sellers/"))) redirect("/404");
  if (!response?.ok) return null;
  return response.json().catch(() => null);
}

export function price(rubles: number) {
  return rubles === 0 ? "Бесплатно" : rubles.toLocaleString("ru-RU") + " ₽";
}
