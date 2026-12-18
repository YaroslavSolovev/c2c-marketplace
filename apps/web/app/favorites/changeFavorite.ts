"use server";

import { revalidatePath } from "next/cache";
import { apiBase, authHeaders } from "../../lib/session";

export async function changeFavorite(id: number, add: boolean) {
  if (!Number.isSafeInteger(id) || id < 1) return 400;
  const response = await fetch(`${apiBase}/api/me/favorites/${id}`, {
    method: add ? "PUT" : "DELETE",
    headers: await authHeaders(),
    signal: AbortSignal.timeout(6000),
  });
  if (response.ok) revalidatePath("/favorites");
  return response.status;
}
