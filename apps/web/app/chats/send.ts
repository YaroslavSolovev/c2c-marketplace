"use server";

import { apiBase, authHeaders } from "../../lib/session";

export async function send(listingId: number, buyerId: number, text: string) {
  if (!Number.isSafeInteger(listingId) || !Number.isSafeInteger(buyerId)) return false;
  const response = await fetch(`${apiBase}/api/chats/${listingId}/${buyerId}`, {
    method: "POST",
    headers: { ...await authHeaders(), "Content-Type": "application/json" },
    body: JSON.stringify({ text }),
    signal: AbortSignal.timeout(6000),
  });
  return response.ok;
}

export async function readMessages(listingId: number, buyerId: number, after: number) {
  if (![listingId, buyerId, after].every(Number.isSafeInteger)) return null;
  const path = `/api/chats/${listingId}/${buyerId}`;
  const response = await fetch(apiBase + path + (after ? "?after=" + after : ""), {
    headers: await authHeaders(), cache: "no-store", signal: AbortSignal.timeout(6000),
  });
  if (response.status === 401) return "login";
  if (!response.ok) return null;
  const { messages, listing, buyer } = await response.json();
  return { messages, unavailable: !!(listing.owner?.blocked || buyer?.blocked) };
}
