"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import ListingCard from "../ListingCard";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Listing } from "../../lib/api";

export type ListingPage = { items: Listing[]; total: number; page: number; totalPages: number };

// Запоминаем позицию в каталоге, сами объявления получаем заново.
type Position = { url: string; listing: number; page: number; scroll: number };
let previousView: Position | undefined;

export function CatalogBack({ id }: { id: number }) {
  const [url, setUrl] = useState("/listings");
  useEffect(() => {
    if (previousView?.listing === id) setUrl(previousView.url);
  }, [id]);
  return <Link className="back" href={url}>{url.includes("?") ? "К результатам поиска" : "Все объявления"}</Link>;
}

export default function Feed({ initial, filters }: { initial: ListingPage; filters: string }) {
  const [data, setData] = useState(initial);
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
  const marker = useRef<HTMLDivElement>(null);
  const pending = useRef(false);
  const hasMore = data.page < data.totalPages;

  const router = useRouter();
  const [restore, setRestore] = useState<Position>();

  const loadPage = useCallback(async (page: number) => {
    if (pending.current) return;
    pending.current = true;
    setStatus("loading");
    try {
      const response = await fetch(`/listings/feed?${filters}&page=${page}&feed=1`, {
        signal: AbortSignal.timeout(10000), cache: "no-store",
      });
      if (!response.ok) throw new Error();
      const next: ListingPage = await response.json();
      setData(next);
      if (next.total !== initial.total) router.refresh();
      setStatus("idle");
    } catch {
      setStatus("error");
    } finally {
      pending.current = false;
    }
  }, [filters, initial.total, router]);

  useLayoutEffect(() => {
    const saved = previousView;
    previousView = undefined;
    if (saved?.url === location.pathname + location.search) {
      setRestore(saved);
      loadPage(saved.page);
    }
  }, [loadPage]);

  useEffect(() => {
    if (status !== "idle") return;
    if (restore) {
      window.scrollTo(0, restore.scroll);
      setRestore(undefined);
      return;
    }
    if (!hasMore || !marker.current || !window.IntersectionObserver) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) loadPage(data.page + 1);
    }, { rootMargin: "0px 0px 500px" });
    observer.observe(marker.current);
    return () => observer.disconnect();
  }, [hasMore, status, loadPage, data.page, restore]);

  return (
    <>
      <div className="grid">
        {data.items.map(item => (
          <ListingCard key={item.id} item={item} onNavigate={() => {
            previousView = { url: location.pathname + location.search, listing: item.id, page: data.page, scroll: window.scrollY };
          }} />
        ))}
      </div>
      <div className="feedStatus" ref={marker} aria-live="polite">
        {status === "loading" && "Загружаем объявления…"}
        {status === "error" && <span>Не удалось загрузить объявления.</span>}
        {(hasMore || status === "error") && status !== "loading" && (
          <button type="button" onClick={() => loadPage(restore?.page ?? data.page + 1)}>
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
