import { redirect } from "next/navigation";
import { getData, type Listing } from "../../../lib/api";
import { ApiError, BackLink } from "../../states";
import ListingCard from "../../ListingCard";

type Seller = { id: number; name: string; listings: Listing[] };
type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[1-9]\d*$/.test(id) || Number(id) > 2147483647) return {};
  const data = await getData<Seller>("sellers/" + id);
  return { title: data?.name };
}

export default async function SellerPage({ params }: Props) {
  const { id } = await params;
  if (!/^[1-9]\d*$/.test(id) || Number(id) > 2147483647) redirect("/404");
  const seller = await getData<Seller>("sellers/" + id);
  if (!seller) return <ApiError />;
  return (
    <>
      <BackLink />
      <div className="sellerBox sellerProfile">
        <div className="sellerIdentity">
          <span className="sellerAvatar" aria-hidden>{seller.name[0]}</span>
          <div><small>{seller.listings[0]?.isDemo ? "Демопрофиль" : "Профиль продавца"}</small><h1>{seller.name}</h1></div>
        </div>
      </div>
      <div className="catalogHeading"><h2>Объявления продавца <small>{seller.listings.length}</small></h2></div>
      <div className="grid">
        {seller.listings.map(item => <ListingCard key={item.id} item={item} />)}
      </div>
    </>
  );
}
