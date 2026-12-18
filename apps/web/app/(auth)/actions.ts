"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { apiBase, authHeaders, cookieName } from "../../lib/session";

export async function signIn(mode: "login" | "register", _error: string, form: FormData): Promise<string> {
  const register = mode === "register";
  const data = {
    email: form.get("email"),
    password: form.get("password"),
    name: register ? form.get("name") : undefined,
  };
  if (register && !String(data.name ?? "").trim()) return "Укажите имя.";

  const path = register ? "/api/auth/register" : "/api/auth/login";
  const response = await fetch(apiBase + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
    signal: AbortSignal.timeout(8000),
  }).catch(() => null);

  if (!response || response.status >= 500) return "Сервер недоступен. Повторите попытку.";
  if (response.status === 400) return "Проверьте почту и длину пароля (от 8 до 128 символов).";
  const result = await response.json();
  if (!response.ok) return result.message;

  const jar = await cookies();
  jar.set(cookieName, result.token, {
    httpOnly: true,
    sameSite: "lax",
    secure: (await headers()).get("x-forwarded-proto") === "https",
    path: "/",
    expires: new Date(result.expiresAt),
  });
  const report = form.get("report");
  if (typeof report === "string" && /^[1-9]\d*$/.test(report)) redirect("/listings/" + report + "#report");
  const favorite = form.get("favorite");
  if (typeof favorite === "string" && /^[1-9]\d*$/.test(favorite)) redirect("/listings/" + favorite);
  const listing = form.get("listing");
  const buyer = form.get("buyer");
  if (typeof listing === "string" && /^[1-9]\d*$/.test(listing)) {
    const suffix = typeof buyer === "string" && /^[1-9]\d*$/.test(buyer) ? "&buyer=" + buyer : "";
    redirect("/chats?listing=" + listing + suffix);
  }
  redirect(result.user.role === "ADMIN" ? "/backoffice" : "/listings");
}

export async function logout() {
  await fetch(apiBase + "/api/auth/logout", {
    method: "POST", headers: await authHeaders(), signal: AbortSignal.timeout(5000),
  }).catch(() => null);
  (await cookies()).delete(cookieName);
  redirect("/listings");
}
