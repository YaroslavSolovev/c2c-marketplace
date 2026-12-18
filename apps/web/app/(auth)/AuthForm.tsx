"use client";

import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { signIn } from "./actions";

export default function AuthForm({ mode }: { mode: "login" | "register" }) {
  const listing = useSearchParams().get("listing");
  const query = listing ? "?listing=" + encodeURIComponent(listing) : "";
  const register = mode === "register";
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = new FormData(event.currentTarget);
    setError("");
    setPending(true);
    try {
      const message = await signIn(mode, form);
      if (message) setError(message);
    } catch {
      setError("Не удалось отправить форму. Попробуйте ещё раз.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="authCard" onSubmit={submit}>
      {listing && <input type="hidden" name="listing" value={listing} />}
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
