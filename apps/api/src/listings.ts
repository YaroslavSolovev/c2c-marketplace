import { Prisma } from "@prisma/client";
import { z } from "zod";
import { db } from "./db.js";

export const listingInclude = { category: true, city: true, owner: { select: { name: true } } } as const;

// Объявления без владельца также видны в каталоге.
export const visibleListing = {
  deletedAt: null,
  OR: [{ ownerId: null }, { owner: { blocked: false } }],
};

const positive = z.string().regex(/^[1-9]\d*$/).transform(Number).pipe(z.int32().positive());
const price = z.string().regex(/^\d+$/).transform(Number).pipe(z.int32().nonnegative());

function pagination(page = 1, limit = 12) {
  return { page, take: limit, skip: (page - 1) * limit };
}

const listingQuery = z.strictObject({
  search: z.string().trim().min(1).max(200).regex(/^[^\0]*$/).optional(),
  categoryId: positive.optional(),
  cityId: positive.optional(),
  minPrice: price.optional(),
  maxPrice: price.optional(),
  sort: z.enum(["price_asc", "price_desc", "newest"]).optional(),
  page: positive.optional(),
  feed: z.literal("1").optional(),
  limit: positive.pipe(z.number().max(100)).optional(),
}).refine(({ minPrice, maxPrice }) =>
  minPrice === undefined || maxPrice === undefined || minPrice <= maxPrice, {
  path: ["maxPrice"], message: "Максимальная цена меньше минимальной.",
}).refine(({ page, limit }) => pagination(page, limit).skip <= 2_147_483_647, {
  path: ["page"], message: "Слишком большое смещение страницы.",
});

const orderings = {
  price_asc: [{ priceRub: "asc" }, { id: "desc" }],
  price_desc: [{ priceRub: "desc" }, { id: "desc" }],
  newest: [{ createdAt: "desc" }, { id: "desc" }],
} satisfies Record<string, Prisma.ListingOrderByWithRelationInput[]>;

export async function listListings(query: unknown) {
  const { search, categoryId, cityId, minPrice, maxPrice, sort, page, limit, feed } = listingQuery.parse(query);
  const where: Prisma.ListingWhereInput = {
    ...visibleListing,
    categoryId,
    cityId,
    priceRub: { gte: minPrice, lte: maxPrice },
    // PostgreSQL ILIKE treats %, _ and backslash specially. Search for literal characters.
    title: search ? { contains: search.replace(/[\\%_]/g, "\\$&"), mode: "insensitive" } : undefined,
  };
  const orderBy: Prisma.ListingOrderByWithRelationInput[] = sort ? orderings[sort] : [{ id: "desc" }];
  const options = { where, orderBy, include: listingInclude };

  if (page === undefined && limit === undefined) {
    return db.listing.findMany(options);
  }

  const { page: currentPage, skip, take } = pagination(page, limit);
  // Для ленты заново выбираем все видимые карточки в актуальном порядке.
  const range = feed ? { skip: 0, take: Math.min(skip + take, 2147483647) } : { skip, take };
  // Both reads must see the same rows even during concurrent writes.
  const [items, total] = await db.$transaction([
    db.listing.findMany({ ...options, ...range }),
    db.listing.count({ where }),
  ], { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead });

  return { items, total, page: currentPage, limit: take, totalPages: Math.ceil(total / take) };
}
