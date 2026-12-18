import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import { getData } from "../../lib/api";
import { authHeaders, currentUser } from "../../lib/session";
import { ApiError } from "../states";
import { LiveUpdates, Composer } from "./Live";
import styles from "./chat.module.css";

type Chat = {
  buyerId: number;
  buyer?: { name: string };
  listing: { id: number; title: string; photoId: string | null; owner: { name: string } | null };
  messages: { id: number; text: string; senderId: number; createdAt: string }[];
};

type Props = { searchParams: Promise<{ listing?: string; buyer?: string }> };

export default async function Chats({ searchParams }: Props) {
  const user = await currentUser();
  const { listing, buyer } = await searchParams;
  if (listing && !/^[1-9]\d*$/.test(listing)) notFound();
  if (buyer && !/^[1-9]\d*$/.test(buyer)) notFound();
  if (!user) redirect(listing ? "/login?listing=" + listing : "/login");
  const headers = await authHeaders();

  if (!listing) {
    const chats = await getData<Chat[]>("chats", headers);
    if (!chats) return <ApiError />;
    return (
      <section className={styles.panel}>
        <LiveUpdates />
        <h1>Сообщения</h1>
        {!chats.length && <p>Пока нет сообщений. Чтобы начать диалог, откройте <Link href="/listings">объявление</Link> и нажмите «Написать продавцу».</p>}
        {chats.map(({ listing, buyer, buyerId, messages }) => (
          <Link className={styles.row} key={listing.id + "-" + buyerId}
            href={`/chats?listing=${listing.id}&buyer=${buyerId}`}>
            {listing.photoId && <img src={"/photos/" + listing.photoId} alt="" />}
            <div>
              <strong>{buyerId === user.id ? listing.owner?.name : buyer?.name}</strong>
              <div>{listing.title}</div>
              <p>{messages[0]?.text}</p>
            </div>
          </Link>
        ))}
      </section>
    );
  }

  const buyerId = Number(buyer ?? user.id);
  const chat = await getData<Chat>(`chats/${listing}/${buyerId}`, headers);
  if (!chat) return <p>Не удалось открыть диалог. <Link href="/chats">К сообщениям</Link></p>;
  const seller = user.id !== buyerId;
  return (
    <section className={styles.panel} key={listing + "-" + buyerId}>
      <Link href="/chats">← Все сообщения</Link>
      <Link className={styles.row} href={"/listings/" + listing}>
        {chat.listing.photoId && <img src={"/photos/" + chat.listing.photoId} alt="" />}
        <div>
          <strong>{seller ? chat.buyer?.name : chat.listing.owner?.name}</strong>
          <div>{chat.listing.title}</div>
        </div>
      </Link>
      <div className={styles.history} role="log" aria-label="Переписка">
        {!chat.messages.length && <p>Задайте продавцу вопрос об объявлении.</p>}
        {chat.messages.map(msg => (
          <div key={msg.id} className={msg.senderId === user.id ? styles.mine : styles.theirs}>
            {msg.text}
            <time dateTime={msg.createdAt}>{new Date(msg.createdAt).toLocaleString("ru-RU", {
              day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Moscow",
            })}</time>
          </div>
        ))}
        <LiveUpdates count={chat.messages.length} />
      </div>
      <Composer listingId={Number(listing)} buyerId={buyerId} />
    </section>
  );
}
