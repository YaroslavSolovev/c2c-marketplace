import { Router } from "express";
import { z } from "zod";
import { db } from "./db.js";
import { requireUser } from "./auth.js";

export const chats = Router();
chats.use(requireUser);

const person = { select: { name: true, blocked: true } };
const product = { select: { id: true, title: true, deletedAt: true, photoId: true, isDemo: true, ownerId: true, owner: person } };
const number = z.string().regex(/^[1-9]\d*$/).transform(Number).pipe(z.int32());
const params = z.object({ listingId: number, buyerId: number });
const message = z.strictObject({ text: z.string().trim().min(1).max(2000).regex(/^[^\0]*$/) });

chats.get("/", async (_req, res) => {
  const userId = res.locals.user.id;
  const rows = await db.chat.findMany({
    where: { OR: [{ buyerId: userId }, { listing: { ownerId: userId } }] },
    select: {
      buyerId: true, buyer: person, listing: product,
      messages: { orderBy: { id: "desc" }, take: 1, select: { text: true } },
    },
    orderBy: { updatedAt: "desc" },
  });
  res.json(rows);
});

// Только покупатель может начать диалог. Продавец может ответить в существующем.
const thread = "/:listingId/:buyerId";
chats.use(thread, async (req, res, next) => {
  const { listingId, buyerId } = params.parse(req.params);
  const userId = res.locals.user.id;
  const listing = await db.listing.findUniqueOrThrow({ where: { id: listingId }, ...product });
  if (!listing.ownerId || listing.ownerId === buyerId) return res.sendStatus(400);
  const key = { listingId, buyerId };
  if (userId !== buyerId && userId !== listing.ownerId) return res.sendStatus(403);
  if (userId !== buyerId || listing.deletedAt || listing.owner?.blocked) {
    await db.chat.findUniqueOrThrow({ where: { listingId_buyerId: key }, select: { id: true } });
  }
  res.locals.key = key;
  res.locals.listing = listing;
  next();
});

chats.get(thread, async (req, res) => {
  const after = req.query.after === undefined ? 0 : number.parse(req.query.after);
  const chat = await db.chat.findUnique({
    where: { listingId_buyerId: res.locals.key },
    select: { buyer: person, messages: { where: { id: { gt: after } }, orderBy: { id: "asc" } } },
  });
  res.json({ listing: res.locals.listing, buyer: chat?.buyer, messages: chat?.messages ?? [] });
});

chats.post(thread, async (req, res) => {
  const { text } = message.parse(req.body);
  const key = res.locals.key;
  const recipient = res.locals.user.id === key.buyerId ? res.locals.listing.ownerId : key.buyerId;
  await db.user.findUniqueOrThrow({ where: { id: recipient, blocked: false }, select: { id: true } });
  const messages = { create: { senderId: res.locals.user.id, text } };
  await db.chat.upsert({
    where: { listingId_buyerId: key },
    create: { ...key, messages },
    update: { updatedAt: new Date(), messages },
  });
  res.sendStatus(201);
});
