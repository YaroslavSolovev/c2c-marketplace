export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[a-f0-9-]{36}$/.test(id)) return new Response(null, { status: 404 });

  const base = process.env.API_BASE_URL ?? "http://127.0.0.1:4000";
  const response = await fetch(`${base}/api/photos/${id}`, { cache: "no-store" });
  if (!response.ok) return new Response(null, { status: response.status });
  return new Response(response.body, { headers: { "Content-Type": "image/webp" } });
}
