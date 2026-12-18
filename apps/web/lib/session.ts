import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export const apiBase = process.env.API_BASE_URL ?? "http://127.0.0.1:4000";
export const cookieName = "market_session";

type User = { favoriteIds: number[]; id: number; name: string; email: string; role: "USER" | "ADMIN" };

export async function authHeaders(): Promise<Record<string, string>> {
  const token = (await cookies()).get(cookieName)?.value;
  return token && /^[a-f0-9]{64}$/.test(token) ? { Authorization: "Bearer " + token } : {};
}

export const readSession = cache(async (): Promise<User | null | undefined> => {
  const headers = await authHeaders();
  if (!headers.Authorization) return null;
  const response = await fetch(apiBase + "/api/auth/me", {
    headers, cache: "no-store", signal: AbortSignal.timeout(5000),
  }).catch(() => null);
  if (response?.status === 401) return null;
  if (!response?.ok) return undefined;
  return response.json();
});

export async function currentUser() {
  const user = await readSession();
  if (user === undefined) redirect("/unavailable");
  return user;
}

export async function requireAdmin() {
  const user = await currentUser();
  if (!user) redirect("/login");
  if (user.role !== "ADMIN") redirect("/listings");
}
