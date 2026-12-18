"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Send } from "lucide-react";
import { readMessages, send } from "./send";
import styles from "./chat.module.css";

export type Message = { id: number; text: string; senderId: number; createdAt: string };
type Props = { unavailable: boolean; initial: Message[]; userId: number; listingId: number; buyerId: number };

export function LiveUpdates() {
  const router = useRouter();
  useEffect(() => {
    const timer = setInterval(() => {
      if (!document.hidden) router.refresh();
    }, 3000);
    return () => clearInterval(timer);
  }, [router]);
  return null;
}

export function Conversation({ unavailable, initial, userId, listingId, buyerId }: Props) {
  const router = useRouter();
  const [messages, setMessages] = useState(initial);
  const [text, setText] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);
  const [offline, setOffline] = useState(false);
  const history = useRef<HTMLDivElement>(null);
  const atBottom = useRef(true);
  const lastId = messages.at(-1)?.id ?? 0;

  async function refresh() {
    const result = await readMessages(listingId, buyerId, lastId).catch(() => null);
    if (result === "login") {
      window.location.replace(`/login?listing=${listingId}&buyer=${buyerId}`);
      return;
    }
    if (result && result.unavailable !== unavailable) router.refresh();
    const rows: Message[] | undefined = result?.messages;
    setOffline(!rows);
    if (rows?.length) {
      setMessages(old => old.concat(rows.filter(row => row.id > (old.at(-1)?.id ?? 0))));
    }
  }

  useEffect(() => {
    const timer = setInterval(() => {
      if (!document.hidden) refresh();
    }, 3000);
    return () => clearInterval(timer);
  }, [lastId, listingId, buyerId, unavailable]);

  useEffect(() => {
    const box = history.current;
    if (box && atBottom.current) box.scrollTop = box.scrollHeight;
  }, [lastId]);

  async function submit() {
    if (pending || !text.trim()) return;
    setPending(true);
    const ok = await send(listingId, buyerId, text).catch(() => false);
    setError(!ok);
    if (ok) {
      setText("");
      atBottom.current = true;
      await refresh();
    }
    setPending(false);
  }

  return (
    <>
      <div className={styles.history} role="log" aria-label="Переписка" ref={history}
        onScroll={event => {
          const box = event.currentTarget;
          atBottom.current = box.scrollHeight - box.clientHeight - box.scrollTop < 48;
        }}>
        {!messages.length && <p>Задайте продавцу вопрос об объявлении.</p>}
        {messages.map(msg => (
          <div key={msg.id} className={msg.senderId === userId ? styles.mine : styles.theirs}>
            {msg.text}
            <time dateTime={msg.createdAt}>{new Date(msg.createdAt).toLocaleString("ru-RU", {
              day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Moscow",
            })}</time>
          </div>
        ))}
      </div>
      {offline && <p role="status">Нет связи. Пробуем подключиться…</p>}
      {unavailable ? <p role="status">Собеседник недоступен. Переписка сохранена.</p> : (
      <form method="post" className={styles.compose} onSubmit={event => { event.preventDefault(); submit(); }}>
        <input aria-label="Сообщение" placeholder="Напишите сообщение…" maxLength={2000}
          value={text} readOnly={pending} onChange={event => setText(event.target.value)} />
        <button className="primary" aria-label="Отправить" disabled={pending || !text.trim()}><Send size={20} /></button>
      </form>)}
      {!unavailable && error && <p role="alert">Не удалось отправить сообщение. Попробуйте ещё раз.</p>}
    </>
  );
}
