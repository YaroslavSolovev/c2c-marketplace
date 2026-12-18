import Link from "next/link";
import { MessageCircle } from "lucide-react";

export default function ContactSeller({ listingId }: { listingId: number }) {
  return (
    <Link className="primary contactSeller" href={"/chats?listing=" + listingId}>
      <MessageCircle size={19} /> Написать продавцу
    </Link>
  );
}
