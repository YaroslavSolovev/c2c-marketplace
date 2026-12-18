"use client";

import Link from "next/link";
import { ImageIcon, MapPin } from "lucide-react";
import { price, type Listing } from "../lib/api";
import FavoriteButton from "./favorites/FavoriteButton";

export default function ListingCard({ item, onNavigate }: { item: Listing; onNavigate?: () => void }) {
  return (
    <div className="listingCard">
      <Link className="ticket" href={`/listings/${item.id}`} prefetch={false} onNavigate={onNavigate}>
        {item.photoId ? <img className="cover" loading="lazy" src={`/photos/${item.photoId}`} alt="" />
          : <div className="cover placeholder"><ImageIcon size={34} />Без фото</div>}
        {item.isDemo && <span className="demoLabel">Демо</span>}
        <strong>{price(item.priceRub)}</strong>
        <h3>{item.title}</h3>
        <div className="location"><MapPin size={15} /><span>{item.city.name}</span><span>{item.category.name}</span></div>
      </Link>
      <FavoriteButton id={item.id} ownerId={item.ownerId} />
    </div>
  );
}
