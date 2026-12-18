import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import { getData } from "../../lib/api";
import { authHeaders, currentUser } from "../../lib/session";
import { ApiError } from "../states";
import { LiveUpdates, Conversation, type Message } from "./Live";
import styles from "./chat.module.css";

type Chat = {
  buyerId: number;
  buyer?: { name: string; blocked: boolean };
  listing: { id: number; title: string; deletedAt: string | null; isDemo: boolean; photoId: string | null; owner: { name: string; blocked: boolean } | null };
  messages: Message[];
};

type Props = { searchParams: Promise<{ listing?: string; buyer?: string }> };

export const metadata = { title: "Сообщения" };

export default async function Chats({ searchParams }: Props) {
  const user = await currentUser();
  const { listing, buyer } = await searchParams;
  if (listing && !/^[1-9]\d*$/.test(listing)) notFound();
  if (buyer && !/^[1-9]\d*$/.test(buyer)) notFound();
  if (!user) {
    const suffix = buyer ? "&buyer=" + buyer : "";
    redirect(listing ? "/login?listing=" + listing + suffix : "/login");
  }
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
            {!listing.deletedAt && !listing.owner?.blocked && listing.photoId && <img src={"/photos/" + listing.photoId} alt="" />}
            <div>
              <strong>{buyerId === user.id ? listing.owner?.name : buyer?.name}</strong>
              <div>{listing.title}{listing.deletedAt && " · Объявление удалено"}</div>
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
      <Link href="/chats">Все сообщения</Link>
      {chat.listing.deletedAt || chat.listing.owner?.blocked ? (
        <div className={styles.row}>
          <div>
            <strong>{seller ? chat.buyer?.name : chat.listing.owner?.name}</strong>
            <div>{chat.listing.title} · {chat.listing.deletedAt ? "Объявление удалено" : "Объявление недоступно"}</div>
          </div>
        </div>
      ) : <Link className={styles.row} href={"/listings/" + listing}>
        {chat.listing.photoId && <img src={"/photos/" + chat.listing.photoId} alt="" />}
        <div>
          <strong>{seller ? chat.buyer?.name : chat.listing.owner?.name}</strong>
          <div>{chat.listing.title}</div>
        </div>
      </Link>}
      {chat.listing.isDemo && <small>Демочат. Не отправляйте личные данные или деньги.</small>}
      <Conversation unavailable={!!(chat.listing.owner?.blocked || chat.buyer?.blocked)} initial={chat.messages} userId={user.id} listingId={Number(listing)} buyerId={buyerId} />
    </section>
  );
}
