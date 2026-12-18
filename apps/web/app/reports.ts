"use server";

import { revalidatePath } from "next/cache";
import { apiBase, authHeaders } from "../lib/session";

async function request(path: string, method: "POST" | "PATCH", body: object) {
  const response = await fetch(apiBase + "/api/reports" + path, {
    method,
    headers: { ...await authHeaders(), "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(8000),
  });
  return response.status;
}

export async function reportListing(listingId: number, reason: string) {
  return request("", "POST", { listingId, reason });
}

export async function reviewReport(id: number, status: "UPHELD" | "DISMISSED") {
  if (!Number.isSafeInteger(id) || id < 1) return 400;
  const code = await request("/" + id, "PATCH", { status });
  if (code === 204) revalidatePath("/", "layout");
  return code;
}
