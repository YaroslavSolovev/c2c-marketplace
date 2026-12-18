import { requireAdmin } from "./auth.js";
import { Router } from "express";
import { z } from "zod";
import { photoFields } from "./photo.js";
import { db } from "./db.js";
import { listListings, listingInclude as include } from "./listings.js";

const text = z.string().trim().min(1).max(200).regex(/^[^\0]*$/);
const id = z.int32().positive();
const category = z.strictObject({ name: text });
const city = z.strictObject({ name: text, region: text });
const listing = z.strictObject({
  title: text,
  description: z.string().trim().min(1).max(10000).regex(/^[^\0]*$/),
  photo: z.base64().nullable().optional(),
  priceRub: z.int32().nonnegative(),
  categoryId: id,
  cityId: id,
});

type Resource<T> = {
  list(query: unknown): Promise<unknown>;
  get(id: number): Promise<unknown>;
  create(data: T): Promise<unknown>;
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
    res.status(201).json(await resource.create(data));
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

resources.use("/cities", routes(city, city.partial(), {
  list: () => db.city.findMany({ orderBy }),
  get: (id) => db.city.findUniqueOrThrow({ where: { id } }),
  create: (data) => db.city.create({ data }),
  update: (id, data) => db.city.update({ where: { id }, data }),
}));

resources.use("/listings", routes(listing, listing.partial(), {
  list: listListings,
  get: (id) => db.listing.findUniqueOrThrow({ where: { id }, include }),
  create: async ({ photo, ...fields }) => {
    const data = { ...fields, ...await photoFields(photo) };
    return db.listing.create({ data, include });
  },
  update: async (id, { photo, ...fields }) => {
    const data = { ...fields, ...await photoFields(photo) };
    return db.listing.update({ where: { id }, data, include });
  },
}));

resources.get("/photos/:id", async (req, res) => {
  const photoId = z.uuid().parse(req.params.id);
  const item = await db.listing.findUniqueOrThrow({
    where: { photoId },
    select: { photo: true },
  });
  if (!item.photo) return res.sendStatus(404);
  res.type("image/webp").send(Buffer.from(item.photo));
});

resources.get("/stats", requireAdmin, async (_req, res) => {
  const [listings, categories, cities] = await Promise.all([
    db.listing.count(),
    db.category.count(),
    db.city.count(),
  ]);

  res.json({ listings, categories, cities });
});
