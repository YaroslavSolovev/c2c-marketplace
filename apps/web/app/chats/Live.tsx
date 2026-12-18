"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Send } from "lucide-react";
import { send } from "./send";
import styles from "./chat.module.css";

export function LiveUpdates({ count }: { count?: number }) {
  const router = useRouter();
  const end = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    function refresh() {
      if (!document.hidden) router.refresh();
    }
    const timer = setInterval(refresh, 3000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [router]);

  useEffect(() => {
    const history = end.current?.parentElement;
    if (history) history.scrollTop = history.scrollHeight;
  }, [count]);
  return count === undefined ? null : <span ref={end} />;
}

export function Composer({ listingId, buyerId }: { listingId: number; buyerId: number }) {
  const router = useRouter();
  const [text, setText] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);

  async function submit() {
    if (pending || !text.trim()) return;
    setPending(true);
    setError(false);
    const ok = await send(listingId, buyerId, text).catch(() => false);
    if (ok) {
      setText("");
      router.refresh();
    } else setError(true);
    setPending(false);
  }

  return (
    <>
      <form className={styles.compose} onSubmit={event => { event.preventDefault(); submit(); }}>
        <input aria-label="Сообщение" placeholder="Напишите сообщение…" maxLength={2000}
          value={text} readOnly={pending} onChange={event => setText(event.target.value)} />
        <button className="primary" aria-label="Отправить" disabled={pending || !text.trim()}><Send size={20} /></button>
      </form>
      {error && <p role="alert">Не удалось отправить сообщение. Попробуйте ещё раз.</p>}
    </>
  );
}
