"use server";

import { revalidatePath } from "next/cache";
import { apiBase, authHeaders, requireAdmin } from "../../../lib/session";

export async function setBlocked(id: number, blocked: boolean, reason?: string) {
  await requireAdmin();
  if (!Number.isSafeInteger(id) || id < 1 || typeof blocked !== "boolean") return false;

  const response = await fetch(`${apiBase}/api/users/${id}`, {
    method: "PATCH",
    headers: { ...await authHeaders(), "Content-Type": "application/json" },
    body: JSON.stringify({ blocked, reason }),
    signal: AbortSignal.timeout(8000),
  });
  if (response.ok) revalidatePath("/", "layout");
  return response.ok;
}
