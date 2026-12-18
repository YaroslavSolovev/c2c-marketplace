"use client";

import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { useActionState } from "react";
import { signIn } from "./actions";

export default function AuthForm({ mode }: { mode: "login" | "register" }) {
  const params = useSearchParams();
  const listing = params.get("listing");
  const report = params.get("report");
  const favorite = params.get("favorite");
  const buyer = params.get("buyer");
  const query = params.size ? "?" + params.toString() : "";
  const register = mode === "register";
  const [error, action, pending] = useActionState(signIn.bind(null, mode), "");

  return (
    <form className="authCard" action={action}>
      {listing && <input type="hidden" name="listing" value={listing} />}
      {report && <input type="hidden" name="report" value={report} />}
      {favorite && <input type="hidden" name="favorite" value={favorite} />}
      {buyer && <input type="hidden" name="buyer" value={buyer} />}
      <h1>{register ? "Регистрация" : "Вход в аккаунт"}</h1>
      {register && <label>Имя<input name="name" autoComplete="name" maxLength={60} required /></label>}
      <label>Электронная почта
        <input type="email" name="email" autoComplete="email" maxLength={254} required />
      </label>
      <label>Пароль
        <input type="password" name="password" required minLength={8} maxLength={128}
          autoComplete={register ? "new-password" : "current-password"} />
        {register && <small>От 8 до 128 символов</small>}
      </label>
      {error && <p role="alert">{error}</p>}
      <button className="primary" disabled={pending}>
        {pending ? "Подождите…" : register ? "Создать аккаунт" : "Войти"}
      </button>
      {register
        ? <p>Уже есть аккаунт? <Link href={"/login" + query}>Войти</Link></p>
        : <p>Нет аккаунта? <Link href={"/register" + query}>Зарегистрироваться</Link></p>}
    </form>
  );
}
