import { getData } from "../../../lib/api";
import type { ListingPage } from "../Feed";

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const results = await getData<ListingPage>(`listings?${params}`);
  if (!results) return new Response(null, { status: 503 });
  return Response.json(results);
}
