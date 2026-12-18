"use client";

import { useRouter } from "next/navigation";
import ListingCard from "../ListingCard";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Listing } from "../../lib/api";

export type ListingPage = { items: Listing[]; total: number; page: number; totalPages: number };

// Запоминаем позицию в каталоге, сами объявления получаем заново.
type Position = { url: string; page: number; scroll: number };
let previousView: Position | undefined;

export default function Feed({ initial, filters }: { initial: ListingPage; filters: string }) {
  const [data, setData] = useState(initial);
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
  const marker = useRef<HTMLDivElement>(null);
  const pending = useRef<AbortController | null>(null);
  const hasMore = data.page < data.totalPages;

  const router = useRouter();
  const [restore, setRestore] = useState<Position>();

  useLayoutEffect(() => {
    const saved = previousView;
    previousView = undefined;
    if (saved?.url === location.href) {
      // Кнопка «Назад» может вернуть старую первую страницу из кэша Next.js.
      setRestore(saved);
      setStatus("loading");
      router.refresh();
    } else if (restore) {
      setData(initial);
      setStatus("idle");
    }
  }, [initial, router]);

  const loadMore = useCallback(async () => {
    if (!hasMore || pending.current) return;
    const controller = new AbortController();
    pending.current = controller;
    setStatus("loading");
    try {
      const response = await fetch(`/listings/feed?${filters}&page=${data.page + 1}`, {
        signal: controller.signal,
        cache: "no-store",
      });
      if (!response.ok) throw new Error();
      const next: ListingPage = await response.json();
      setData(current => {
        const ids = new Set(current.items.map(item => item.id));
        const fresh = next.items.filter(item => !ids.has(item.id));
        return { ...next, items: [...current.items, ...fresh] };
      });
      setStatus("idle");
    } catch {
      if (!controller.signal.aborted) setStatus("error");
    } finally {
      if (pending.current === controller) pending.current = null;
    }
  }, [data.page, filters, hasMore]);

  useEffect(() => () => pending.current?.abort(), []);

  useEffect(() => {
    if (status !== "idle") return;
    const saved = restore;
    if (saved) {
      if (hasMore && data.page < saved.page) {
        loadMore();
        return;
      }
      window.scrollTo(0, saved.scroll);
      setRestore(undefined);
    }
    if (!hasMore || !marker.current || !window.IntersectionObserver) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) loadMore();
    }, { rootMargin: "0px 0px 500px" });
    observer.observe(marker.current);
    return () => observer.disconnect();
  }, [hasMore, status, loadMore, data.page, restore]);

  return (
    <>
      <div className="grid">
        {data.items.map(item => (
          <ListingCard key={item.id} item={item} onNavigate={() => {
            previousView = { url: location.href, page: data.page, scroll: window.scrollY };
          }} />
        ))}
      </div>
      <div className="feedStatus" ref={marker} aria-live="polite">
        {status === "loading" && "Загружаем объявления…"}
        {status === "error" && <span>Не удалось загрузить объявления.</span>}
        {hasMore && status !== "loading" && (
          <button type="button" onClick={loadMore}>
            {status === "error" ? "Повторить" : "Показать ещё"}
          </button>
        )}
        {!hasMore && data.page > 1 && (
          <>
            <span>Вы посмотрели все объявления</span>
            <button type="button" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>Наверх</button>
          </>
        )}
      </div>
    </>
  );
}
