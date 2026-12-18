import { requireAdmin, requireUser } from "./auth.js";
import { Router } from "express";
import { z } from "zod";
import { photoFields } from "./photo.js";
import { db } from "./db.js";
import { visibleListing, listListings, listingInclude as include } from "./listings.js";

const text = z.string().trim().min(1).max(200).regex(/^[^\0]*$/);
const id = z.int32().positive();
const category = z.strictObject({ name: text });
const city = z.strictObject({ name: text, region: text });
const listing = z.strictObject({
  title: text,
  condition: text.nullable().optional(),
  meeting: text.nullable().optional(),
  description: z.string().trim().min(1).max(10000).regex(/^[^\0]*$/),
  photo: z.base64().nullable().optional(),
  priceRub: z.int32().nonnegative(),
  categoryId: id,
  cityId: id,
});

type Resource<T> = {
  list(query: unknown): Promise<unknown>;
  get(id: number): Promise<unknown>;
  create(data: T, userId: number): Promise<unknown>;
  update(id: number, data: Partial<T>): Promise<unknown>;
};

function routes<T extends object>(
  schema: z.ZodType<T>,
  patch: z.ZodType<Partial<T>>,
  resource: Resource<T>,
) {
  const router = Router();
  router.param("id", (_req, res, next, value) => {
    const parsed = z.string().regex(/^[1-9]\d*$/).transform(Number).pipe(id).parse(value);
    res.locals.id = parsed;
    next();
  });

  router.get("/", async (req, res) => {
    res.json(await resource.list(req.query));
  });
  router.get("/:id", async (_req, res) => {
    res.json(await resource.get(res.locals.id));
  });
  router.post("/", requireAdmin, async (req, res) => {
    const data = schema.parse(req.body);
    res.status(201).json(await resource.create(data, res.locals.user.id));
  });
  router.patch("/:id", requireAdmin, async (req, res) => {
    const data = patch.parse(req.body);
    if (!Object.keys(data).length) {
      res.status(400).json({ message: "Укажите хотя бы одно поле." });
      return;
    }
    res.json(await resource.update(res.locals.id, data));
  });
  return router;
}

export const resources = Router();
const orderBy = { id: "desc" } as const;

resources.use("/categories", routes(category, category.partial(), {
  list: () => db.category.findMany({ orderBy }),
  get: (id) => db.category.findUniqueOrThrow({ where: { id } }),
  create: (data) => db.category.create({ data }),
  update: (id, data) => db.category.update({ where: { id }, data }),
}));

resources.get("/cities/counts", async (_req, res) => {
  const rows = await db.city.findMany({ include: { _count: { select: { listings: { where: visibleListing } } } } });
  res.json(rows.map(({ _count, ...city }) => ({ ...city, count: _count.listings })));
});

resources.use("/cities", routes(city, city.partial(), {
  list: () => db.city.findMany({ orderBy }),
  get: (id) => db.city.findUniqueOrThrow({ where: { id } }),
  create: (data) => db.city.create({ data }),
  update: (id, data) => db.city.update({ where: { id }, data }),
}));

resources.use("/listings", routes(listing, listing.partial(), {
  list: listListings,
  get: (id) => db.listing.findUniqueOrThrow({ where: { id, ...visibleListing }, include }),
  create: async ({ photo, ...fields }, ownerId) => {
    const data = { ...fields, ownerId, ...await photoFields(photo) };
    return db.listing.create({ data, include });
  },
  update: async (id, { photo, ...fields }) => {
    const data = { ...fields, ...await photoFields(photo) };
    return db.listing.update({ where: { id, deletedAt: null }, data, include });
  },
}));

resources.get("/photos/:id", async (req, res) => {
  const photoId = z.uuid().parse(req.params.id);
  const item = await db.listing.findUniqueOrThrow({
    where: { photoId, ...visibleListing },
    select: { photo: true },
  });
  if (!item.photo) return res.sendStatus(404);
  res.type("image/webp").send(Buffer.from(item.photo));
});

resources.get("/stats", requireAdmin, async (_req, res) => {
  const [listings, categories, cities, pendingReports] = await Promise.all([
    db.listing.count({ where: visibleListing }),
    db.category.count(),
    db.city.count(),
    db.report.count({ where: { status: "PENDING" } }),
  ]);

  res.json({ listings, categories, cities, pendingReports });
});

resources.get("/users", requireAdmin, async (_req, res) => {
  const users = await db.user.findMany({
    where: { role: "USER" },
    select: { id: true, name: true, email: true, blocked: true, blockReason: true },
    orderBy,
  });
  res.set("Cache-Control", "no-store").json(users);
});

resources.patch("/users/:id", requireAdmin, async (req, res) => {
  const userId = listingId.parse(req.params.id);
  const change = z.discriminatedUnion("blocked", [
    z.strictObject({ blocked: z.literal(true), reason: z.string().trim().min(1).max(500).regex(/^[^\0]+$/) }),
    z.strictObject({ blocked: z.literal(false) }),
  ]).parse(req.body);
  await db.user.update({
    where: { id: userId, role: "USER" },
    data: change.blocked
      ? { blocked: true, blockReason: change.reason, sessions: { deleteMany: {} } }
      : { blocked: false, blockReason: null },
    select: { id: true },
  });
  res.sendStatus(204);
});

// Личные данные всегда привязаны к текущей сессии.
resources.use("/me", requireUser);

resources.get("/sellers/:id", async (req, res) => {
  const sellerId = listingId.parse(req.params.id);
  const seller = await db.user.findFirstOrThrow({
    where: { id: sellerId, blocked: false, listings: { some: { deletedAt: null } } },
    select: { id: true, name: true, listings: { where: { deletedAt: null }, include, orderBy } },
  });
  res.json(seller);
});

resources.get("/me/listings", async (_req, res) => {
  const ownerId = res.locals.user.id;
  res.json(await db.listing.findMany({ where: { ownerId, deletedAt: null }, include, orderBy }));
});

resources.post("/me/listings", async (req, res) => {
  const { photo, ...fields } = listing.parse(req.body);
  const data = { ...fields, ownerId: res.locals.user.id, ...await photoFields(photo) };
  res.status(201).json(await db.listing.create({ data, include }));
});

const listingId = z.string().regex(/^[1-9]\d*$/).transform(Number).pipe(id);

// Сохраняем историю переписки по снятому объявлению.
async function removeListing(id: number, ownerId?: number) {
  await db.listing.update({
    where: { id, ownerId, deletedAt: null },
    data: { deletedAt: new Date() },
    select: { id: true },
  });
}

resources.delete("/listings/:id", requireAdmin, async (req, res) => {
  await removeListing(listingId.parse(req.params.id));
  res.sendStatus(204);
});

resources.delete("/me/listings/:id", async (req, res) => {
  await removeListing(listingId.parse(req.params.id), res.locals.user.id);
  res.sendStatus(204);
});

resources.patch("/me/listings/:id", async (req, res) => {
  const where = { id: listingId.parse(req.params.id), ownerId: res.locals.user.id, deletedAt: null };
  const changes = listing.partial().parse(req.body);
  if (!Object.keys(changes).length) return res.status(400).json({ message: "Нет изменений." });
  const { photo, ...fields } = changes;
  const data = { ...fields, ...await photoFields(photo) };
  res.json(await db.listing.update({ where, data, include }));
});

resources.get("/me/favorites", async (_req, res) => {
  const favorites = await db.favorite.findMany({
    where: { userId: res.locals.user.id, listing: visibleListing },
    orderBy: { createdAt: "desc" },
    select: { listing: { include } },
  });
  res.json(favorites.map(row => row.listing));
});

resources.put("/me/favorites/:id", async (req, res) => {
  const userId = res.locals.user.id;
  const id = listingId.parse(req.params.id);
  const item = await db.listing.findUniqueOrThrow({ where: { id, ...visibleListing }, select: { ownerId: true } });
  if (item.ownerId === userId) {
    return res.status(400).json({ message: "Нельзя добавить своё объявление." });
  }
  await db.favorite.createMany({ data: [{ userId, listingId: id }], skipDuplicates: true });
  res.sendStatus(204);
});

resources.delete("/me/favorites/:id", async (req, res) => {
  await db.favorite.deleteMany({
    where: { userId: res.locals.user.id, listingId: listingId.parse(req.params.id) },
  });
  res.sendStatus(204);
});
